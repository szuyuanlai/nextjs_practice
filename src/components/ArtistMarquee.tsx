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
};

const normalizeArtistStatus = (status?: string | null) => {
  const value = (status ?? "").toLowerCase();

  if (["idle", "available", "open", "free"].includes(value)) return "idle";
  if (["busy", "full", "booked", "occupied"].includes(value)) return "busy";
  if (["closed", "paused", "unavailable"].includes(value)) return "closed";

  return "idle";
};

export function ArtistMarquee() {
  const [artists, setArtists] = useState<Artist[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      const result = await supabase?.from("profiles")
        .select("id,full_name,display_name,avatar_url,cover_url,bio,status")
        .in("role", ["ARTIST", "artist"])
        .order("display_name")
        .abortSignal(controller.signal);
      if (controller.signal.aborted) return;
      setFailed(!result || !!result.error);
      setArtists(result?.data ?? []);
    }
    void load();
    return () => controller.abort();
  }, [attempt]);

  if (!artists) return (
    <div role="status" aria-label="載入繪師中" className="flex gap-4 overflow-hidden py-2">
      {[1, 2, 3, 4].map(i => <div key={i} className="h-[330px] w-[min(280px,76vw)] shrink-0 animate-pulse rounded-[22px] bg-sky-50" />)}
    </div>
  );
  if (!artists.length) return (
    <div role="status" className="p-8 text-center text-slate-600">
      {failed ? <>暫時無法載入繪師資料。<button className="p-2 font-bold text-studio" onClick={() => { setArtists(null); setAttempt(attempt + 1); }}>重新載入</button></> : "目前尚無合作繪師。"}
    </div>
  );

  // Repeat complete sets so the last card flows seamlessly into the first.
  const copies = Math.ceil(12 / artists.length);
  const expandedArtists = Array.from({ length: copies }, () => artists).flat();

  const renderTrack = (trackKey: string) => (
    <div key={trackKey} className="flex min-w-max shrink-0 gap-4 pr-4">
      {expandedArtists.map((artist, index) => {
        const duplicate = trackKey === "track-b" || index >= artists.length;
        const artistName = artist.display_name?.trim() || artist.full_name || "聯名畫師";
        const normalizedStatus = normalizeArtistStatus(artist.status);
        const statusConfig =
          normalizedStatus === "idle"
            ? { label: "可接委託", className: "bg-emerald-500 text-white" }
            : normalizedStatus === "busy"
              ? { label: "需排單", className: "bg-amber-500 text-white" }
              : { label: "暫停接單", className: "bg-rose-500 text-white" };
        const coverUrl = artist.cover_url?.trim() || "";

        return (
          <article
            aria-hidden={duplicate || undefined}
            key={`${trackKey}-${artist.id}-${index}`}
            className={(duplicate ? "motion-reduce:hidden " : "") + "relative flex w-[min(280px,76vw)] shrink-0 flex-col overflow-hidden rounded-[22px] border border-sky-100 bg-white shadow-sm"}
          >
            <div className="relative aspect-video overflow-hidden bg-[linear-gradient(120deg,#dbeafe_0%,#e0f2fe_45%,#f0f9ff_100%)]">
              {coverUrl ? (
                <Image src={coverUrl} alt="" fill unoptimized className="object-cover" />
              ) : null}
              <span
                className={[
                  "absolute right-3 top-3 z-10 inline-flex rounded-md px-2.5 py-1 text-xs font-bold shadow-sm",
                  statusConfig.className,
                ].join(" ")}
              >
                {statusConfig.label}
              </span>
            </div>

            <div className="flex flex-1 flex-col px-4 pb-4">
              <div className="relative z-10 mb-3 -mt-8 ml-4 flex items-end gap-3">
                <Avatar src={artist.avatar_url} name={artistName} size={64} className="size-16 shadow-sm ring-4 ring-white" />

                <div className="min-w-0 flex-1 pb-0.5">
                  <h3 className="truncate text-lg font-black text-slate-900">{artistName}</h3>
                  <p className="text-xs font-semibold text-sky-700">聯名畫師</p>
                </div>
              </div>

              <p className="mb-4 line-clamp-3 text-sm leading-6 text-slate-600">
                {artist.bio ?? "熱愛角色設計與品牌故事共創，正在準備更多作品分享。"}
              </p>

              <Link
                tabIndex={duplicate ? -1 : undefined}
                aria-label={`觀賞${artistName}的作品`}
                href={`/artists/${artist.id}`}
                className="mt-auto inline-flex items-center justify-center gap-2 rounded-full bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-700"
              >
                觀賞作品 <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </article>
        );
      })}
    </div>
  );

  return (
    <div className="relative w-full overflow-hidden motion-reduce:overflow-x-auto motion-safe:[mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)] py-2">
      <div className="animate-marquee flex w-max motion-reduce:mx-auto">
        {renderTrack("track-a")}
        <div className="flex motion-reduce:hidden">{renderTrack("track-b")}</div>
      </div>
    </div>
  );
}
