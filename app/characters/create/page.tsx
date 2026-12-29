"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { ArrowLeft, Sparkles } from "lucide-react";
import { getSupabaseClient } from "@/src/lib/supabase/client";
import CharacterDNAForm from "@/src/components/CharacterDNAForm";

function CharacterCreator() {
  const artist = useSearchParams().get("artist") ?? "";
  const router = useRouter();
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    let isCancelled = false;

    const loadSession = async () => {
      const supabase = getSupabaseClient();

      if (!supabase) {
        if (!isCancelled) {
          setAuthLoading(false);
        }
        return;
      }

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (isCancelled) {
        return;
      }

      if (!user) {
        const path = artist ? "/characters/create?artist=" + encodeURIComponent(artist) : "/characters/create";
        router.replace("/login?redirectTo=" + encodeURIComponent(path));
        return;
      }

      setAuthLoading(false);
    };

    void loadSession();

    return () => {
      isCancelled = true;
    };
  }, [router, artist]);

  if (authLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[linear-gradient(180deg,#f1fbff_0%,#edf7ff_18%,#ffffff_100%)] px-4">
        <div className="rounded-2xl border border-sky-100 bg-white px-5 py-4 text-slate-600 shadow-sm">載入中...</div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[linear-gradient(180deg,#f1fbff_0%,#edf7ff_18%,#ffffff_100%)] px-4 py-8 text-slate-800 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <Link href="/" className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-sky-700 transition hover:text-sky-800">
          <ArrowLeft className="h-4 w-4" />
          返回首頁
        </Link>

        <section className="mb-8 rounded-[30px] border border-sky-100 bg-white p-6 shadow-sm sm:p-8">
          <p className="mb-2 inline-flex items-center gap-2 rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-sky-700">
            <Sparkles className="h-3.5 w-3.5" />
            創建角色
          </p>
          <h1 className="text-3xl font-black tracking-tight text-slate-900">創建角色檔案</h1>
          <p className="mt-3 max-w-3xl text-slate-600">
            填寫角色設定和參考素材，確認內容後選擇繪師，送出委託。
          </p>
        </section>

        <CharacterDNAForm preferredArtist={artist} />
      </div>
    </main>
  );
}


export default function CreateCharacterPage() {
  return <Suspense fallback={<p className="p-12 text-center">載入角色表單中…</p>}><CharacterCreator /></Suspense>;
}
