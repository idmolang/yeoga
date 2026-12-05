import type { Metadata, Viewport } from "next";
import Link from "next/link";
import Logo from "@/components/Logo";
import Icon from "@/components/Icon";
import AppShell from "@/components/shell/AppShell";
import { getUser } from "@/lib/supabase/server";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "여가 · 말로만 가던 여행, 이번엔 진짜", template: "%s · 여가" },
  description: "사람을 모으고, 날짜와 예산을 함께 정하고, 같이 준비하는 여행 계획 서비스",
};

export const viewport: Viewport = {
  viewportFit: "cover", // 하단 고정 버튼이 safe area 를 반영하도록
  themeColor: "#fbf9f6",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const user = await getUser();

  // 로그인 후 화면은 공통 틀(왼쪽 메뉴바·경로 헤더·오른쪽 패널 자리) 안에 그린다
  if (user) {
    return (
      <html lang="ko" className="h-full antialiased">
        <head>
          <link rel="preconnect" href="https://fonts.googleapis.com" />
          <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
          <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700;900&display=swap" />
        </head>
        <body className="min-h-full">
          <AppShell>{children}</AppShell>
        </body>
      </html>
    );
  }

  return (
    <html lang="ko" className="h-full antialiased">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700;900&display=swap" />
      </head>
      <body className="flex min-h-full flex-col">
        <a href="#main-content" className="skip-link">본문으로 바로가기</a>
        <header className="site-header">
          <div className="header-inner">
            <Logo height={28} />
            {!user && <nav className="public-nav" aria-label="메인 메뉴"><Link href="/#how-it-works" className="header-guide">이용 방법</Link><Link href="/login" className="header-login">로그인<Icon name="arrow" className="size-4" /></Link></nav>}
          </div>
        </header>
        <main id="main-content" className="app-main">{children}</main>
      </body>
    </html>
  );
}
