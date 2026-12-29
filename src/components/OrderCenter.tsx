"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ClipboardList, LoaderCircle, Package, PenTool, RefreshCw, Search, ShieldCheck } from "lucide-react";
import { supabase } from "@/src/lib/supabase/client";
import { dateOf, stages, statusLabels, titleOf, type OrderPage, type Stage, type Summary } from "@/src/lib/order-center";
import { OrderDialog } from "./OrderDialog";

const badge = {
  pending: "bg-amber-50 text-amber-800", active: "bg-blue-50 text-blue-700",
  done: "bg-teal-50 text-teal-800", closed: "bg-rose-50 text-rose-700", other: "bg-slate-100 text-slate-700",
};
const initial = { category: "all", stage: "all" as Stage, keyword: "", oldest: false, page: 1 };
const control = "min-w-0 rounded-xl border border-blue-100 bg-white px-3 py-3 text-sm hover:border-blue-300";

export function OrderCenter({ admin = false }: { admin?: boolean }) {
  const router = useRouter();
  const previousViewer = useRef<string | undefined>(undefined);
  const [viewer, setViewer] = useState<string>();
  const [filters, setFilters] = useState(initial);
  const [page, setPage] = useState<OrderPage>();
  const [selection, setSelection] = useState<Summary>();
  const [failure, setFailure] = useState<"forbidden" | "network">();
  const [refresh, setRefresh] = useState(0);
  const [busy, setBusy] = useState(true);
  const [saved, setSaved] = useState("");

  useEffect(() => {
    const subscription = supabase?.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        router.replace("/login?redirectTo=" + encodeURIComponent(admin ? "/admin/orders" : "/orders"));
      }
      const next = session?.user.id;
      if (next !== previousViewer.current) {
        previousViewer.current = next;
        setSaved("");
        setFailure(undefined);
        setFilters(initial);
        setPage(undefined);
        setSelection(undefined);
        setBusy(true);
        setViewer(next);
      }
    }).data.subscription;
    return () => subscription?.unsubscribe();
  }, [router, admin]);

  useEffect(() => {
    const client = supabase;
    if (!viewer || !client) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      const { data, error } = await client.rpc("order_center", {
        all_customers: admin, category: filters.category, stage: filters.stage,
        keyword: filters.keyword, oldest_first: filters.oldest, page_number: filters.page,
      }).abortSignal(controller.signal);
      if (controller.signal.aborted) return;
      if (error || !data) {
        setPage(undefined);
        setFailure(error?.code === "42501" ? "forbidden" : "network");
      } else {
        setFailure(undefined);
        setPage(data);
      }
      setBusy(false);
    }, filters.keyword ? 220 : 0);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [admin, filters, viewer, refresh]);

  function change(values: Partial<typeof initial>) {
    setSaved("");
    setBusy(true);
    setFilters({ ...filters, page: 1, ...values });
  }

  function reload() {
    setBusy(true);
    setRefresh(v => v + 1);
  }

  return (
    <main className="mx-auto max-w-[1220px] px-4 py-8 sm:px-8 sm:py-12">
      <div className="mb-7 flex items-center justify-between gap-3">
        <div>
          <p className="mb-2 flex items-center gap-1.5 text-sm font-bold text-studio">
            {admin ? <><ShieldCheck size={17} />管理後台</> : <><ClipboardList size={17} />訂單中心</>}
          </p>
          <h1 className="text-2xl font-black sm:text-3xl">{admin ? "全站訂單管理" : "我的訂單"}</h1>
        </div>
        <button onClick={() => { setSaved(""); reload(); }} disabled={busy || !supabase} className={control + " flex items-center gap-2 font-bold text-studio"}>
          <RefreshCw size={16} className={busy ? "animate-spin" : ""} />重新整理
        </button>
      </div>
      {saved && <p className="mb-4 text-sm text-teal-800" role="status">{saved}</p>}
      <section aria-label="訂單列表" className="rounded-3xl border border-blue-100 bg-white shadow-sm shadow-blue-950/5">
        {page && <>
          <div className="grid grid-cols-2 gap-3 p-4 md:grid-cols-[1fr_160px_150px] sm:p-6">
            <label className={control + " col-span-2 flex items-center gap-2 focus-within:border-studio md:col-span-1"}>
              <Search size={18} className="shrink-0 text-slate-500" />
              <input type="search" aria-label="搜尋訂單" maxLength={120} className="w-full min-w-0 outline-none max-sm:text-base" value={filters.keyword}
                onChange={e => change({ keyword: e.target.value })}
                placeholder={admin ? "訂單編號、委託人、角色、商品或繪師" : "訂單編號、角色、商品或繪師"} />
            </label>
            <select aria-label="訂單類型" value={filters.category} onChange={e => change({ category: e.target.value })} className={control}>
              <option value="all">全部類型</option>
              <option value="character">角色委託</option>
              <option value="merch">周邊訂製</option>
            </select>
            <select aria-label="時間排序" value={String(filters.oldest)} onChange={e => change({ oldest: e.target.value === "true" })} className={control}>
              <option value="false">最新優先</option>
              <option value="true">最早優先</option>
            </select>
          </div>
          <div className="flex flex-wrap gap-2 border-b border-blue-100 px-4 pb-5 sm:px-6">
            {(Object.keys(stages) as Stage[]).map(key =>
              key === "other" && !page.counts.other && filters.stage !== key ? null : (
                <button key={key} aria-pressed={filters.stage === key} onClick={() => change({ stage: key })}
                  className="rounded-full bg-blue-50 px-3.5 py-2 text-sm font-bold text-blue-900 transition hover:bg-blue-100 aria-pressed:bg-studio aria-pressed:text-white">
                  {stages[key]} <span className="ml-1 tabular-nums">{page.counts[key]}</span>
                </button>
              ))}
            <button onClick={() => change(initial)} className="ml-auto px-2 py-2 text-sm font-bold text-studio hover:underline">清除篩選</button>
          </div>
        </>}
        {!supabase || (!busy && failure) ? (
          <div role="alert" className="px-4 py-20 text-center">
            <h2 className="mb-4 text-xl font-bold">{failure === "forbidden" ? "此頁面僅限管理員查看" : "無法載入訂單，請稍後再試。"}</h2>
            {failure === "forbidden" ? <Link className="text-studio" href="/orders">查看我的訂單</Link> : <button className="text-studio" onClick={reload}>重新載入</button>}
          </div>
        ) : !page ? (
          <div role="status" className="flex items-center justify-center gap-2 py-24 text-studio"><LoaderCircle size={20} className="animate-spin" />正在讀取訂單…</div>
        ) : (
          <div aria-busy={busy} className="transition-opacity aria-busy:opacity-60">
            {page.rows.length === 0 ? (
              <div role="status" className="px-4 py-20 text-center">
                <ClipboardList className="mx-auto mb-3 text-blue-400" size={32} />
                <p className="mb-3 font-bold">{filters.keyword || filters.category !== "all" || filters.stage !== "all" ? "找不到符合條件的訂單" : "目前還沒有訂單"}</p>
                {filters.keyword || filters.category !== "all" || filters.stage !== "all" ? <button className="text-studio" onClick={() => change(initial)}>顯示全部訂單</button>
                  : !admin && <Link href="/characters/create" className="text-studio">創建第一個角色</Link>}
              </div>
            ) : page.rows.map(row => {
              const Icon = row.kind === "character" ? PenTool : Package;
              return (
                <button key={row.kind + row.id} disabled={busy} onClick={() => setSelection(row)}
                  className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center gap-x-3 gap-y-2 border-b border-slate-100 p-4 text-left transition hover:bg-blue-50/60 sm:px-6 md:grid-cols-[auto_minmax(0,1fr)_minmax(0,.85fr)_150px_88px_auto] md:gap-x-5">
                  <span className="grid size-10 place-items-center rounded-xl bg-blue-50 text-studio"><Icon size={20} /></span>
                  <span className="min-w-0"><span className="block truncate font-bold">{titleOf(row)}</span>
                    <span className="text-xs text-slate-500">{row.kind === "character" ? "角色委託" : "周邊訂製"} · #{row.id.slice(0, 8)}</span>
                  </span>
                  <span className="col-span-3 col-start-2 row-start-2 truncate text-sm text-slate-600 md:col-auto md:row-auto">
                    {admin && <span className="mr-3 font-bold md:block md:truncate">{row.customer || row.user_id?.slice(0, 8) || "未具名"}</span>}
                    繪師　{row.artist || "尚未指派"}
                  </span>
                  <span className="col-span-3 col-start-2 row-start-3 text-xs text-slate-500 tabular-nums md:col-auto md:row-auto md:text-sm">{dateOf(row)}</span>
                  <span className={"justify-self-end rounded-full px-3 py-1.5 text-xs font-bold " + badge[row.progress]}>{statusLabels[row.status ?? ""] ?? "其他"}</span>
                  <ChevronRight size={17} className="text-slate-400" />
                </button>
              );
            })}
            <div className="flex items-center justify-between gap-2 p-4 text-sm text-slate-600 sm:px-6">
              <span aria-live="polite">共 {page.total} 筆</span>
              <div className="flex items-center gap-3">
                <button aria-label="上一頁" disabled={busy || page.page <= 1} onClick={() => change({ page: page.page - 1 })} className="rounded-lg border border-blue-100 p-2 disabled:opacity-35"><ChevronLeft size={18} /></button>
                {page.page} / {page.pages}
                <button aria-label="下一頁" disabled={busy || page.page >= page.pages} onClick={() => change({ page: page.page + 1 })} className="rounded-lg border border-blue-100 p-2 disabled:opacity-35"><ChevronRight size={18} /></button>
              </div>
            </div>
          </div>
        )}
      </section>
      {selection && <OrderDialog row={selection} admin={admin} onClose={() => setSelection(undefined)}
        onSaved={() => { setSaved("已更新訂單 #" + selection.id.slice(0, 8) + " 的狀態。"); setSelection(undefined); reload(); }} />}
    </main>
  );
}
