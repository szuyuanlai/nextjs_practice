import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Brush, ClipboardPenLine, Gift, Palette, Sparkles } from "lucide-react";
import { ArtistMarquee } from "@/src/components/ArtistMarquee";
import styles from "./home.module.css";

const steps = [
  { title: "填寫角色設定", copy: "描述角色的個性、外觀與配色，附上你喜歡的參考圖。", icon: ClipboardPenLine },
  { title: "繪師創作", copy: "選擇喜歡的繪師，送出委託後隨時查看製作進度。", icon: Brush },
  { title: "接收完稿", copy: "在訂單中心查看完成的作品，再為角色訂製專屬周邊。", icon: Gift },
];

function SectionTitle({ english, title }: { english: string; title: string }) {
  return (
    <div className="text-center">
      <p className="text-xs font-bold tracking-[.22em] text-studio">{english}</p>
      <h2 className="mt-2 flex items-center justify-center gap-4 text-[30px] font-black tracking-wide sm:text-4xl">
        <span className={styles.star} />{title}<span className={styles.star} />
      </h2>
    </div>
  );
}

export default function HomePage() {
  return (
    <main id="top" className="bg-white">
      <section className={styles.hero}>
        <div className={styles.heroContent}>
          <div className={styles.copy}>
            <p className="flex items-center gap-3 text-[11px] font-bold tracking-[.17em] text-studio sm:text-[13px]">
              <span className="h-0.5 w-8 bg-studio" />CHARACTER DESIGN STUDIO
            </p>
            <h1 className={styles.headline}>
              打造專屬你的<br />
              <span className="relative text-studio">二次元角色
                <svg aria-hidden="true" className="absolute -bottom-[.18em] left-0 h-[.23em] w-full" viewBox="0 0 340 16" preserveAspectRatio="none">
                  <path d="M1 14Q122 -7 337 6Q167 3 12 16Z" fill="#74ceff" />
                </svg>
                <Sparkles className="absolute -right-[.83em] top-[.05em] size-[.62em] rotate-12 fill-sky-300 text-sky-300" strokeWidth={1.2} />
              </span>
            </h1>
            <p className="mt-7 text-[15px] leading-[1.85] font-medium tracking-wide text-[#425875] sm:text-[17px] lg:mt-9 lg:text-lg">
              從角色設定、繪師委託到周邊訂製，<br />讓你想像中的角色走進日常。
            </p>
            <div className="mt-7 flex gap-3 sm:mt-9 sm:gap-4">
              <Link className={styles.primary} href="/characters/create">創建角色 <ArrowRight size={19} /></Link>
              <Link className={styles.secondary} href="#artists"><Palette size={19} />探索繪師</Link>
            </div>
          </div>
          <div className={styles.art}>
            <Image
              src="/hero-character-banner.jpg"
              alt="角色立繪展示"
              width={1546}
              height={2048}
              preload
              unoptimized
              className="h-auto w-full"
            />
          </div>
        </div>
        <svg className={styles.wave} viewBox="0 0 1440 64" preserveAspectRatio="none" aria-hidden="true">
          <path fill="white" d="M0 12C380 118 1000 -45 1440 22V64H0Z" />
        </svg>
      </section>
      <section id="process" className="mx-auto max-w-[1240px] px-[5%] pt-8 pb-16 sm:pt-10 lg:pb-24 xl:px-10">
        <SectionTitle title="訂製流程" english="HOW IT WORKS" />
        <ol className="mt-9 grid gap-5 md:grid-cols-3 lg:gap-7">
          {steps.map(({ title, copy, icon: Icon }, index) => (
            <li key={title} className="relative rounded-3xl border border-[#d6e9ff] bg-linear-to-br from-[#f1f8ff] to-white p-6 lg:p-8">
              <span className="absolute top-4 right-6 text-[52px] leading-none font-black tracking-tight text-[#d9eaff]">0{index + 1}</span>
              <div className="relative mb-5 grid size-14 place-items-center rounded-2xl bg-blue-100/85 text-studio">
                <Icon size={31} strokeWidth={1.8} /><span className={styles.star + " absolute -top-1 -right-1"} />
              </div>
              <h3 className="text-xl font-bold">{title}</h3>
              <p className="mt-2 leading-7 text-slate-600">{copy}</p>
            </li>
          ))}
        </ol>
      </section>
      <section id="artists" className="bg-[#f2f8ff] px-[5%] py-16">
        <SectionTitle title="合作繪師" english="OUR ARTISTS" />
        <div className="mx-auto mt-9 max-w-[1160px] overflow-hidden rounded-[28px] border border-sky-100 bg-white p-4 shadow-sm sm:p-5">
          <ArtistMarquee />
        </div>
      </section>
      <footer className="flex flex-wrap items-center justify-center gap-6 px-5 py-7 text-sm text-slate-600">
        <span className="font-bold">© szuyuanlai</span>
        <Link href="/orders" className="hover:text-studio">訂單查詢</Link>
        <Link href="#top" className="hover:text-studio">回到頂端 ↑</Link>
      </footer>
    </main>
  );
}
