"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ExternalLink, X } from "lucide-react";
import { dateOf, fileLinks, statusLabels, titleOf, type Summary } from "@/src/lib/order-center";
import { supabase } from "@/src/lib/supabase/client";
import type { Character, Order } from "@/src/types/order";

type Detail = Partial<Character & Order> & {
  character_sheet_url?: string;
  character_icon_url?: string;
  recipient_name?: string;
  phone?: string;
  attachment_url?: string;
  notes?: string;
  appearance_description?: string;
  personality?: string;
};

function Field({ label, value }: { label: string; value: unknown }) {
  if (typeof value !== "string" || !value.trim()) return null;
  return <div className="grid grid-cols-[5rem_1fr] gap-3 py-1.5 leading-6">
    <dt className="text-slate-500">{label}</dt><dd className="whitespace-pre-wrap wrap-anywhere">{value}</dd>
  </div>;
}

function Files({ label, links }: { label: string; links: string[] }) {
  return links.map((href, i) => <a key={i} href={href} target="_blank" rel="noreferrer"
    className="inline-flex items-center gap-2 rounded-lg bg-blue-50 px-3 py-2 text-sm font-bold text-studio hover:bg-blue-100">
    {label} {i + 1}<ExternalLink size={15} />
  </a>);
}

type Props = { row: Summary; admin: boolean; onClose: () => void; onSaved: () => void };

export function OrderDialog({ row, admin, onClose, onSaved }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [detail, setDetail] = useState<Detail>();
  const [next, setNext] = useState(row.status ?? "");
  const [failure, setFailure] = useState("");
  const [saving, setSaving] = useState(false);
  const character = row.kind === "character";
  const table = character ? "characters" : "orders";
  const options = character ? ["draft", "in_progress", "completed"]
    : ["pending", "approved", "in_progress", "rejected", "completed", "delivered"];
  const shipping = detail?.shipping_address;

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    const controller = new AbortController();
    supabase?.from(table).select("*").eq("id", row.id).abortSignal(controller.signal).single()
      .then(({ data, error }) => {
        if (controller.signal.aborted) return;
        if (error) setFailure("無法讀取明細，請關閉後重新整理。");
        else if (data.status !== row.status) setFailure("訂單狀態已變更，請重新整理。");
        else setDetail(data);
      });
    return () => {
      controller.abort();
      element?.close();
    };
  }, [table, row]);

  async function save() {
    if (!supabase || !admin || !options.includes(next) || saving) return;
    setSaving(true);
    setFailure("");
    // A concurrent edit or an RLS denial must not appear as a successful save.
    let query = supabase.from(table).update({ status: next }).eq("id", row.id);
    query = row.status === null ? query.is("status", null) : query.eq("status", row.status);
    const { error } = await query.select("id").single();
    if (error) {
      setFailure("未能更新。請確認權限並重新整理，檢查訂單是否已變更。");
      setSaving(false);
      return;
    }
    onSaved();
  }

  return (
    <dialog ref={dialog} aria-labelledby="order-name" onCancel={e => { e.preventDefault(); if (!saving) onClose(); }}
      onClick={e => { if (e.target === dialog.current && !saving) onClose(); }}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[min(92vw,580px)] overflow-y-auto rounded-3xl bg-white text-ink shadow-2xl backdrop:bg-blue-950/40">
      <div>
        <div className="sticky top-0 flex items-center justify-between gap-2 border-b border-blue-100 bg-white px-6 py-5">
          <div>
            <p className="mb-1 text-sm font-bold text-studio">{character ? "角色委託" : "周邊訂製"} · {statusLabels[row.status ?? ""] ?? row.status ?? "其他"}</p>
            <h2 id="order-name" className="text-xl font-bold wrap-anywhere">{titleOf(row)}</h2>
          </div>
          <button aria-label="關閉明細" className="rounded-full bg-blue-50 p-2 text-studio" onClick={onClose} disabled={saving}><X size={20} /></button>
        </div>
        <div className="p-6 text-sm">
          <dl>
            <Field label="訂單編號" value={row.id} />
            <Field label="建立時間" value={dateOf(row)} />
            {admin && <><Field label="委託人" value={row.customer || "未具名"} /><Field label="會員編號" value={row.user_id} /></>}
            <Field label="繪師" value={row.artist || "尚未指派"} />
          </dl>
          {!detail && !failure && <p role="status" className="mt-4 text-studio">正在讀取明細…</p>}
          {detail && <>
            <dl className="mt-4 border-t border-blue-100 pt-4">
              <Field label="角色名稱" value={row.character_name} />
              {character ? <>
                <Field label="性別" value={detail.character_gender} />
                <Field label="個性" value={detail.personality_tags?.join("、")} />
                <Field label="背景故事" value={detail.bio} />
                <Field label="髮型與髮色" value={[detail.hairstyle, detail.hair_color].filter(Boolean).join(" · ")} />
                <Field label="眼型與瞳色" value={[detail.eye_style, detail.eye_color].filter(Boolean).join(" · ")} />
                <Field label="身高體型" value={detail.height_body_type} />
                <Field label="服裝配件" value={detail.outfit_accessories} />
                <Field label="主題色" value={detail.theme_color} />
                <Field label="額外需求" value={detail.additional_notes} />
              </> : <>
                <Field label="周邊類型" value={detail.merch_type} />
                <Field label="姿勢" value={detail.pose} />
                <Field label="表情" value={detail.expression} />
                <Field label="場景" value={detail.background_scene} />
                <Field label="其他需求" value={detail.notes} />
                <Field label="外觀" value={detail.appearance_description} />
                <Field label="個性" value={detail.personality} />
                <Field label="收件人" value={detail.recipient_name || shipping?.recipient_name || shipping?.name} />
                <Field label="電話" value={detail.phone || shipping?.phone} />
                <Field label="寄送地址" value={typeof shipping === "string" ? shipping : shipping?.address} />
              </>}
            </dl>
            <div className="mt-4 flex flex-wrap gap-2">
              {character && !admin && <Link href={`/characters/${row.id}`} className="rounded-lg bg-blue-50 px-3 py-2 font-bold text-studio">角色檔案</Link>}
              <Files label="參考圖" links={fileLinks(detail.reference_image_urls || detail.attachment_url)} />
              <Files label="交付檔案" links={character ? fileLinks([detail.character_sheet_url, detail.character_icon_url]) : fileLinks(detail.delivery_file_url)} />
            </div>
            {admin && <div className="mt-5 flex flex-wrap gap-3 border-t border-blue-100 pt-5">
              <select aria-label="訂單狀態" value={next} onChange={e => setNext(e.target.value)} disabled={saving}
                className="grow rounded-xl border border-blue-200 bg-white p-3">
                {!options.includes(row.status ?? "") && <option value={row.status ?? ""} disabled>{statusLabels[row.status ?? ""] ?? row.status ?? "未設定"}</option>}
                {options.map(status => <option key={status} value={status}>{statusLabels[status]}</option>)}
              </select>
              <button disabled={saving || !options.includes(next) || next === row.status} onClick={save}
                className="rounded-xl bg-studio px-5 py-3 font-bold text-white hover:bg-blue-700 disabled:opacity-50">
                {saving ? "儲存中…" : "儲存狀態"}
              </button>
            </div>}
          </>}
          {failure && <p role="alert" className="mt-4 text-rose-700">{failure}</p>}
        </div>
      </div>
    </dialog>
  );
}
