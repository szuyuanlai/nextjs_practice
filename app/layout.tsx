import type { Metadata } from "next";
import { Navbar } from "@/src/components/Navbar";
import "./globals.css";

export const metadata: Metadata = {
  title: "szuyuanlai | 角色設計與品牌聯名工作室",
  description: "探索合作繪師、訂製你的二次元角色與專屬周邊，隨時查詢委託進度。",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="zh-Hant" data-scroll-behavior="smooth" className="h-full antialiased">
      <body className="min-h-full">
        <Navbar />
        {children}
      </body>
    </html>
  );
}
