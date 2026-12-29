export const stages = {
  all: "全部",
  pending: "待處理",
  active: "進行中",
  done: "已完成",
  closed: "已拒絕／取消",
  other: "其他",
};

export type Stage = keyof typeof stages;
export type Summary = {
  id: string;
  kind: "character" | "merch";
  progress: Exclude<Stage, "all">;
  status: string | null;
  created_at: string | null;
  character_name: string | null;
  product: string | null;
  customer: string | null;
  user_id: string | null;
  artist: string | null;
};

export type OrderPage = {
  rows: Summary[];
  page: number;
  pages: number;
  total: number;
  counts: Record<Stage, number>;
};

export const statusLabels: Record<string, string> = {
  draft: "待處理", pending: "待處理", approved: "已批准",
  in_progress: "進行中", processing: "進行中", lineart: "線稿中",
  completed: "已完成", delivered: "已交付", finished: "已完成",
  rejected: "已拒絕", canceled: "已取消", cancelled: "已取消",
};

export function titleOf(row: Summary) {
  return row.kind === "character" ? row.character_name || "未命名角色"
    : [row.product || "周邊訂製", row.character_name].filter(Boolean).join(" · ");
}

export function dateOf(row: Summary) {
  return row.created_at ? new Date(row.created_at).toLocaleString("zh-TW", {
    year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false,
  }) : "時間未記錄";
}

export function fileLinks(value: unknown): string[] {
  if (typeof value === "string") {
    try {
      value = JSON.parse(value);
    } catch {
      value = String(value).split(/[\r\n,]+/);
    }
  }
  const files = Array.isArray(value) ? value : [value];
  return files.filter((url): url is string => typeof url === "string" && /^https?:\/\//i.test(url.trim()));
}
