-- Run in the Supabase SQL editor as the database owner on a populated project.
-- Compares each account's visible totals with owner counts. No order data is written.
begin;
do $$
declare
  account record;
  personal jsonb;
  everyone jsonb;
  expected integer;
  n_characters integer := (select count(*) from public.characters);
  n_orders integer := (select count(*) from public.orders);
  checked_admin boolean := false;
  checked_member boolean := false;
begin
  if has_function_privilege('anon', 'public.order_center(boolean,text,text,text,boolean,integer)', 'execute') then
    raise exception 'Anonymous access is enabled';
  end if;

  for account in select id, role from public.profiles loop
    select (select count(*) from public.characters where user_id = account.id)
         + (select count(*) from public.orders where user_id = account.id) into expected;
    perform set_config('request.jwt.claim.sub', account.id::text, true);
    set local role authenticated;
    personal := public.order_center();
    if (personal->>'total')::int <> expected or exists (
      select 1 from jsonb_array_elements(personal->'rows') r where r->>'user_id' is distinct from account.id::text
    ) then raise exception 'Personal scope mismatch'; end if;

    if lower(account.role) = 'admin' then
      checked_admin := true;
      everyone := public.order_center(true);
      if (everyone->>'total')::int <> n_characters + n_orders
         or (public.order_center(true, 'character')->>'total')::int <> n_characters
         or (public.order_center(true, 'merch')->>'total')::int <> n_orders
         or (public.order_center(true, 'all', 'pending')->>'total')::int <> (everyone->'counts'->>'pending')::int
         or jsonb_array_length(everyone->'rows') > 15 then
        raise exception 'Admin totals mismatch';
      end if;
      if n_characters + n_orders > 0 and
         (public.order_center(true, 'all', 'all', '#' || (everyone->'rows'->0->>'id'))->>'total')::int < 1 then
        raise exception 'Order ID search failed';
      end if;
    else
      checked_member := true;
      begin
        perform public.order_center(true);
        raise exception 'Non-admin was granted global access';
      exception when insufficient_privilege then null; end;
    end if;
    reset role;
  end loop;
  if not checked_admin or not checked_member then raise exception 'Need admin and non-admin fixtures'; end if;
end $$;
select 'Order scope tests passed' as result;
rollback;
