import type { Metadata, Viewport } from "next";
import Link from "next/link";
import Icon from "@/components/Icon";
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

  return (
    <html lang="ko" className="h-full antialiased">
      <head>
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700;900&display=swap" />
      </head>
      <body className="flex min-h-full flex-col">
        <a href="#main-content" className="skip-link">본문으로 바로가기</a>
        <header className="site-header">
          <div className="header-inner">
            <Link href="/" className="site-logo">
              여가
            </Link>
            {!user && <nav className="public-nav" aria-label="메인 메뉴"><Link href="/#how-it-works" className="header-guide">이용 방법</Link><Link href="/login" className="header-login">로그인<Icon name="arrow" className="size-4" /></Link></nav>}
            {user && (
              <nav aria-label="내 메뉴" className="flex items-center gap-1 text-sm text-text-tertiary"><Link href="/" className="header-login">내 여행</Link>
                <Link href="/me" className="rounded-md px-2 py-1 transition-colors duration-(--dur-fast) hover:bg-surface-sunken">
                  내 정보
                </Link>
                <form action="/auth/signout" method="post">
                  <button type="submit" className="rounded-md px-2 py-1 transition-colors duration-(--dur-fast) hover:bg-surface-sunken">
                    로그아웃
                  </button>
                </form>
              </nav>
            )}
          </div>
        </header>
        <main id="main-content" className="app-main">{children}</main>
      </body>
    </html>
  );
}
