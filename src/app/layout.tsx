import type { Metadata, Viewport } from "next";
import AppShell from "@/components/shell/AppShell";
import PublicGuard from "@/components/shell/PublicGuard";
import { getUser } from "@/lib/supabase/server";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "여가 · 말로만 가던 여행, 이번엔 진짜", template: "%s · 여가" },
  description: "사람을 모으고, 날짜와 예산을 함께 정하고, 같이 준비하는 여행 계획 서비스",
};

export const viewport: Viewport = {
  viewportFit: "cover", // 하단 고정 버튼이 safe area 를 반영하도록
  themeColor: "#f5f7fd",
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
        <body className="min-h-full" suppressHydrationWarning>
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
      <body className="flex min-h-full flex-col" suppressHydrationWarning>
        <PublicGuard />
        <a href="#main-content" className="skip-link">본문으로 바로가기</a>
        {/* 로그인 전 화면(랜딩·로그인·개인정보 안내)은 각자 새 디자인 틀을 그린다. 공용 헤더는 두지 않는다. */}
        <main id="main-content" className="flex w-full flex-1 flex-col overflow-x-clip">{children}</main>
      </body>
    </html>
  );
}
