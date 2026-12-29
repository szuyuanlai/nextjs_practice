import { LoaderCircle } from "lucide-react";

export default function Loading() {
  return <div role="status" className="flex min-h-[60vh] items-center justify-center gap-2 text-studio">
    <LoaderCircle className="animate-spin" size={20} /> 載入中…
  </div>;
}
