"use client";

import { Avatar } from "./Avatar";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { supabase } from "@/src/lib/supabase/client";

type Artist = {
  id: string;
  full_name: string | null;
  display_name: string | null;
  avatar_url: string | null;
  cover_url: string | null;
  bio: string | null;
  status: string | null;
  portfolios: { image_url: string }[];
};

function availability(status: string | null) {
  switch (status?.toLowerCase()) {
    case "busy": case "booked": case "full": case "occupied": return "需排單";
    case "paused": case "closed": case "unavailable": return "暫停接單";
    default: return "可接委託";
  }
}

export function ArtistGrid() {
  const [artists, setArtists] = useState<Artist[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      const result = await supabase?.from("profiles")
        .select("id,full_name,display_name,avatar_url,cover_url,bio,status,portfolios(image_url)")
        .in("role", ["ARTIST", "artist"])
        .order("display_name")
        .eq("portfolios.is_internal", false)
        .order("is_pinned", { ascending: false, referencedTable: "portfolios" })
        .order("created_at", { ascending: false, referencedTable: "portfolios" })
        .limit(3, { referencedTable: "portfolios" })
        .abortSignal(controller.signal);
      if (controller.signal.aborted) return;
      setFailed(!result || !!result.error);
      setArtists(result?.data ?? []);
    }
    void load();
    return () => controller.abort();
  }, [attempt]);

  if (!artists) return (
    <div role="status" aria-label="載入繪師中" className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {[1, 2, 3].map(i => <div key={i} className="h-56 animate-pulse rounded-2xl bg-blue-100" />)}
    </div>
  );
  if (!artists.length) return (
    <div role="status" className="p-8 text-center text-slate-600">
      {failed ? <>暫時無法載入繪師資料。<button className="p-2 font-bold text-studio" onClick={() => { setArtists(null); setAttempt(attempt + 1); }}>重新載入</button></> : "目前尚無合作繪師。"}
    </div>
  );

  return (
    <div className={artists.length === 1 ? "" : "grid gap-6 sm:grid-cols-2 lg:grid-cols-3"}>
      {artists.map(artist => {
        const name = artist.display_name?.trim() || artist.full_name || "合作繪師";
        const samples = artist.portfolios.map(item => item.image_url).filter(Boolean);
        const featured = artists.length === 1 && samples.length > 0;
        const cover = artist.cover_url || samples[0];
        return (
          <Link href={`/artists/${artist.id}`} key={artist.id}
            className={"group flex overflow-hidden rounded-3xl border border-blue-100 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg " +
              (featured ? "flex-col-reverse md:flex-row-reverse" : "mx-auto w-full max-w-md flex-col")}>
            <div className={featured ? "flex min-h-52 flex-1 gap-1 bg-blue-50 md:min-h-80" : "relative aspect-[2.5] bg-linear-to-tr from-blue-200 to-sky-50"}>
              {featured ? samples.map((src, i) => (
                <div className="relative flex-1 overflow-hidden" key={i}>
                  <Image src={src} alt={name + "的作品 " + (i + 1)} fill unoptimized className="object-cover object-[50%_35%] transition-transform duration-500 group-hover:scale-105" />
                </div>
              )) : cover && <Image src={cover} alt="" fill unoptimized className="object-cover" />}
            </div>
            <div className={featured ? "relative flex flex-col items-start justify-center p-6 md:w-[34%] lg:p-10" : "relative -mt-7 flex flex-1 flex-col items-start px-6 pb-6"}>
              <span className="absolute top-7 right-6 rounded-full bg-sky-50 px-3 py-1 text-xs font-bold text-blue-800">{availability(artist.status)}</span>
              <Avatar name={name} src={artist.avatar_url} size={56} className="size-16 border-4 border-white text-xl" />
              <h3 className="mt-3 max-w-[65%] text-xl font-bold wrap-anywhere">{name}</h3>
              <p className="mt-2 mb-5 line-clamp-2 text-sm leading-6 wrap-anywhere text-slate-600">{artist.bio}</p>
              <span className="mt-auto flex items-center gap-2 text-sm font-bold text-studio">觀賞作品 <ArrowRight size={16} /></span>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
