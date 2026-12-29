"use client";

import Image from "next/image";
import { Avatar } from "./Avatar";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { ChevronDown, LogOut, Menu, UserRound, X } from "lucide-react";
import { supabase } from "@/src/lib/supabase/client";
import { normalizeXAvatarUrl, syncProfileFromAuthUser } from "@/src/lib/supabase/profile-sync";

const links = [
  ["首頁", "/"], ["訂製流程", "/#process"], ["合作繪師", "/#artists"],
  ["我的角色", "/characters"], ["周邊購買", "/shop"], ["訂單查詢", "/orders"],
];
const menuItem = "block rounded-xl px-4 py-3 font-medium hover:bg-blue-50 hover:text-studio";

export function Navbar() {
  const path = usePathname();
  const drawer = useRef<HTMLDialogElement>(null);
  const account = useRef<HTMLDivElement>(null);
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [role, setRole] = useState("");
  const [open, setOpen] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    const subscription = supabase?.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (!session) {
        setRole("");
        setOpen(false);
        drawer.current?.close();
      }
    }).data.subscription;
    const closeOutside = (event: PointerEvent) => {
      if (!account.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", escape);
    return () => {
      subscription?.unsubscribe();
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", escape);
    };
  }, []);

  useEffect(() => {
    const client = supabase;
    if (!user || !client) return;
    let active = true;
    client.from("profiles").select("role").eq("id", user.id).maybeSingle().then(({ data, error }) => {
      if (!active) return;
      setRole(data?.role?.trim().toUpperCase() || "CLIENT");
      if (!data && !error) void syncProfileFromAuthUser(client, user);
    });
    return () => { active = false; };
  }, [user]);

  const close = () => {
    drawer.current?.close();
    setOpen(false);
  };
  const logout = async () => {
    const result = await supabase?.auth.signOut();
    if (result?.error) return setError(true);
    window.location.replace("/");
  };
  const artist = role === "ARTIST" || role === "ADMIN";
  const name = String(user?.user_metadata?.full_name || user?.user_metadata?.name || user?.email?.split("@")[0] || "我的帳戶");
  const rawAvatar = user?.user_metadata?.avatar_url;
  const avatar = typeof rawAvatar === "string" && /^https:\/\//.test(rawAvatar) ? normalizeXAvatarUrl(rawAvatar) : null;
  const profileLinks = (
    <>
      {role === "ADMIN" && <Link onClick={close} className={menuItem + " text-studio"} href="/admin/orders">全站訂單管理</Link>}
      {artist && <Link onClick={close} className={menuItem} href="/artist/orders">客戶委託訂單</Link>}
      <Link onClick={close} className={menuItem} href={artist ? "/artist/profile" : "/account"}>個人資料</Link>
      <Link onClick={close} className={menuItem} href="/characters/create">創建角色</Link>
      <Link onClick={close} className={menuItem + " hidden lg:block"} href="/orders">我的訂單</Link>
      <button onClick={logout} className={menuItem + " flex w-full items-center gap-2 text-slate-600"}><LogOut size={16} />登出</button>
      {error && <p role="alert" className="px-4 text-rose-700">登出失敗，請再試一次。</p>}
    </>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-blue-100/75 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between px-[5%] lg:h-[76px] xl:px-14">
        <Link href="/" onClick={close} className="flex items-center gap-1.5 text-[19px] min-[380px]:text-[23px] font-black tracking-[-.035em] text-ink">
          <Image src="/icon.svg" alt="" width={40} height={40} unoptimized />szuyuanlai
        </Link>
        <nav aria-label="主選單" className="hidden h-full items-center gap-7 text-[15px] font-bold lg:flex xl:gap-10">
          {links.map(([label, href]) => (
            <Link key={href} onClick={close} href={href} aria-current={path === href ? "page" : undefined}
              className="flex h-full items-center border-b-[3px] border-transparent pt-[3px] text-[#364965] transition-colors hover:text-studio aria-[current]:border-studio aria-[current]:text-studio">
              {label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          {role === "ADMIN" && <Link href="/admin/orders" onClick={close} className="rounded-full bg-blue-50 px-2 py-2 text-sm font-bold text-studio hover:bg-blue-100 sm:px-3">管理後台</Link>}
          {user === undefined && supabase ? <div className="h-10 w-24 animate-pulse rounded-full bg-blue-50" /> : user ? (
            <div ref={account} className="relative hidden lg:block">
              <button aria-expanded={open} onClick={() => setOpen(!open)} className="flex items-center gap-2 rounded-full border border-blue-100 p-1.5 pr-3 text-sm font-bold hover:bg-blue-50">
                <Avatar name={name} src={avatar} size={32} className="size-8" />
                <span className="hidden max-w-24 truncate xl:inline">{name}</span><span className="sr-only xl:hidden">{name}</span><ChevronDown size={16} />
              </button>
              {open && <div className="absolute right-0 top-full mt-3 w-52 rounded-2xl border border-blue-100 bg-white p-2 text-sm shadow-xl shadow-blue-950/10">{profileLinks}</div>}
            </div>
          ) : (
            <Link href="/login" className="flex items-center gap-2 rounded-full bg-studio px-3 min-[380px]:px-5 py-2.5 text-sm font-bold text-white transition hover:bg-blue-700 lg:px-6">
              <UserRound size={17} />登入
            </Link>
          )}
          <button aria-label="開啟選單" onClick={() => drawer.current?.showModal()} className="p-2 lg:hidden"><Menu /></button>
        </div>
      </div>
      <dialog ref={drawer} aria-label="導覽選單" onClick={e => { if (e.target === drawer.current) close(); }}
        className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-80 bg-white text-ink backdrop:bg-blue-950/35">
        <div className="min-h-full p-4">
          <div className="mb-2 flex items-center justify-between border-b border-blue-100 pb-3 pl-4 font-bold">
            <span className="truncate">{user ? name : "選單"}</span><button className="p-2" aria-label="關閉選單" onClick={close}><X /></button>
          </div>
          <nav>{links.map(([label, href]) => <Link key={href} href={href} onClick={close} className={menuItem}>{label}</Link>)}</nav>
          <div className="mt-2 border-t border-blue-100 pt-2">
            {user ? profileLinks : <Link className={menuItem + " text-studio"} href="/characters/create" onClick={close}>創建角色</Link>}
          </div>
        </div>
      </dialog>
    </header>
  );
}
