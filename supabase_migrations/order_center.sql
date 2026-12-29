-- Keep profile edits and OAuth sign-up working, but reserve ADMIN assignment
-- for trusted database operations. Existing roles are left untouched.
create or replace function public.guard_order_admin_role()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  if current_user in ('authenticated', 'anon')
     and lower(trim(new.role)) = 'admin'
     and (tg_op = 'INSERT' or lower(coalesce(old.role, '')) <> 'admin') then
    raise exception 'Admin role assignment requires a trusted operator' using errcode = '42501';
  end if;
  return new;
end;
$$;
revoke execute on function public.guard_order_admin_role() from public, anon, authenticated;
drop trigger if exists guard_order_admin_role on public.profiles;
create trigger guard_order_admin_role before insert or update on public.profiles
for each row execute function public.guard_order_admin_role();

-- Respect the caller's existing row policies. Even an artist or admin sees
-- only their own purchases when using the personal order center.
create or replace function public.order_center(
  all_customers boolean default false,
  category text default 'all',
  stage text default 'all',
  keyword text default '',
  oldest_first boolean default false,
  page_number integer default 1
) returns jsonb language plpgsql stable security invoker set search_path = '' as $$
declare
  viewer uuid := auth.uid();
  page_size constant integer := 15;
  result jsonb;
begin
  if viewer is null or (all_customers and not exists (
    select 1 from public.profiles where id = viewer and lower(role) = 'admin'
  )) then
    raise exception 'Forbidden' using errcode = '42501';
  end if;

  with combined as (
    select 'character' as kind, c.id, c.user_id, c.artist_id, c.created_at, c.status,
           c.character_name, c.selected_artist_name, null::text as product
    from public.characters c where all_customers or c.user_id = viewer
    union all
    select 'merch', o.id, o.user_id, coalesce(o.artist_id, c.artist_id), o.created_at, o.status,
           c.character_name, c.selected_artist_name, o.merch_type
    from public.orders o left join public.characters c on c.id = o.character_id
    where all_customers or o.user_id = viewer
  ), items as (
    select b.kind, b.id, b.user_id, b.created_at, b.status, b.character_name, b.product,
           coalesce(nullif(a.display_name,''), nullif(a.full_name,''), b.selected_artist_name) as artist,
           coalesce(nullif(u.display_name,''), nullif(u.full_name,'')) as customer,
           case lower(trim(coalesce(b.status,'')))
             when 'draft' then 'pending' when 'pending' then 'pending'
             when 'approved' then 'active' when 'lineart' then 'active'
             when 'processing' then 'active' when 'in_progress' then 'active'
             when 'delivered' then 'done' when 'completed' then 'done' when 'finished' then 'done'
             when 'rejected' then 'closed' when 'cancelled' then 'closed' when 'canceled' then 'closed'
             else 'other' end as progress
    from combined b
    left join public.profiles u on u.id = b.user_id
    left join public.profiles a on a.id = b.artist_id
  ), matched as (
    select * from items
    where (category = 'all' or kind = category)
      and (trim(keyword) = '' or strpos(lower(concat_ws(' ', id, user_id, customer, character_name, product, artist)),
                                      lower(trim(leading '#' from trim(keyword)))) > 0)
  ), filtered as (
    select * from matched where stage = 'all' or progress = stage
  ), totals as (
    select count(*) as total, greatest(1, ceil(count(*)::numeric / page_size)::int) as pages from filtered
  ), paging as (
    select *, least(greatest(1, page_number), pages) as current_page from totals
  ), page_rows as (
    select * from filtered
    order by case when oldest_first then created_at end asc nulls last,
             created_at desc nulls last, kind, id
    limit page_size offset (select (current_page - 1) * page_size from paging)
  )
  select jsonb_build_object(
    'rows', coalesce((select jsonb_agg(r) from page_rows r), '[]'::jsonb),
    'page', current_page, 'pages', pages, 'total', total,
    'counts', (select jsonb_build_object(
      'all', count(*), 'pending', count(*) filter (where progress = 'pending'),
      'active', count(*) filter (where progress = 'active'),
      'done', count(*) filter (where progress = 'done'),
      'closed', count(*) filter (where progress = 'closed'),
      'other', count(*) filter (where progress = 'other')
    ) from matched)
  ) into result from paging;
  return result;
end;
$$;
revoke execute on function public.order_center(boolean,text,text,text,boolean,integer) from public, anon;
grant execute on function public.order_center(boolean,text,text,text,boolean,integer) to authenticated;
