import { ArtistGrid } from "@/src/components/ArtistGrid";

export default function ArtistsPage() {
  return (
    <main className="mx-auto w-full max-w-[1224px] px-5 py-12 sm:px-8">
      <h1 className="text-3xl font-black">合作繪師</h1>
      <p className="mt-3 mb-8 leading-7 text-slate-600">查看繪師的作品與接單狀態，找到適合你角色的畫風。</p>
      <ArtistGrid />
    </main>
  );
}
