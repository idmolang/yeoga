"use client";

// 로그인 후 모든 화면의 공통 틀: 왼쪽 메뉴바 + 경로 헤더 + 가운데 작업 영역 + 오른쪽 패널 자리
// 페이지를 옮겨도 이 틀은 그대로 있고 안쪽만 바뀐다. 1024px 미만에서는 위쪽 ☰ 바 + 열리는 메뉴.

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import Logo from "@/components/Logo";
import FigmaIcon from "@/components/room/desk/FigmaIcon";
import Menubar, { TRIP_MENU } from "@/components/shell/Menubar";
import { ShellContext, type ShellHeader, type TripNav } from "@/components/shell/ShellContext";
import { listMyTrips, type TripListItem } from "@/lib/db";
import { createClient } from "@/lib/supabase/client";

const STATIC_CRUMB: Record<string, string> = {
  "/": "홈",
  "/new": "새 여행 만들기",
  "/me": "내 정보",
  "/privacy": "개인정보 처리 안내",
  "/onboarding": "처음 설정",
};

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const supabase = useMemo(() => createClient(), []);
  const [trips, setTrips] = useState<TripListItem[] | null>(null);
  const [tick, setTick] = useState(0);
  const [tripNav, setTripNav] = useState<TripNav | null>(null);
  const [header, setHeader] = useState<ShellHeader | null>(null);
  const [panelEl, setPanelEl] = useState<HTMLElement | null>(null);
  const [open, setOpen] = useState(false);
  const [openedAt, setOpenedAt] = useState(pathname);

  // 주소가 바뀔 때마다 내 여행 목록을 다시 읽는다 (새 여행·참여 직후 바로 보이도록)
  useEffect(() => {
    let alive = true;
    listMyTrips(supabase)
      .then((t) => alive && setTrips(t))
      .catch(() => alive && setTrips((prev) => prev ?? []));
    return () => { alive = false; };
  }, [supabase, pathname, tick]);

  // 로그아웃 후 뒤로 가기로 저장된 화면이 복원되면, 로그인 상태가 아닐 때 새로 불러와 로그인 화면으로 보낸다
  useEffect(() => {
    const check = (e: PageTransitionEvent) => {
      if (e.persisted) supabase.auth.getSession().then(({ data }) => { if (!data.session) window.location.reload(); });
    };
    window.addEventListener("pageshow", check);
    return () => window.removeEventListener("pageshow", check);
  }, [supabase]);

  // 앱 틀 안에서 로그인 화면으로 가게 되면(세션 만료 등) 로그인 전 틀로 다시 불러온다 (앱 안 이동은 layout 을 다시 그리지 않으므로)
  useEffect(() => {
    if (pathname === "/login") window.location.reload();
  }, [pathname]);

  const refreshTrips = useCallback(() => setTick((n) => n + 1), []);
  const shell = useMemo(() => ({ trips, refreshTrips, tripNav, setTripNav, header, setHeader, panelEl }), [trips, refreshTrips, tripNav, header, panelEl]);

  // 메뉴가 열린 채 다른 화면으로 가면 닫는다
  const menuOpen = open && openedAt === pathname;

  const code = pathname.startsWith("/t/") ? decodeURIComponent(pathname.split("/")[2] ?? "") : "";
  const mine = code ? trips?.find((t) => t.invite_code === code) : undefined;
  const crumbs = header?.crumbs ?? (STATIC_CRUMB[pathname] ? [STATIC_CRUMB[pathname]] : mine ? [mine.name] : ["여행방"]);
  const viewLabel = tripNav && TRIP_MENU.find((m) => m.id === tripNav.view || (m.id === "dashboard" && (tripNav.view === "respond" || tripNav.view === "confirm")))?.label;
  const path = !header && mine && viewLabel ? [mine.name, viewLabel] : crumbs;
  const chip = header?.chip;

  return (
    <ShellContext.Provider value={shell}>
      <div className="desk flex min-h-svh bg-(--f-bg) text-(--f-text)">
        <a href="#main-content" className="skip-link">본문으로 바로가기</a>
        <aside className="sticky top-0 hidden h-svh w-60 shrink-0 lg:block" aria-label="여행 메뉴">
          <Menubar />
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          {/* 1024px 미만: 위쪽 바 */}
          <div className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b border-(--f-line) bg-(--f-card) px-4 lg:hidden">
            <button type="button" aria-label="메뉴 열기" aria-expanded={menuOpen} onClick={() => { setOpenedAt(pathname); setOpen(true); }} className="-ml-1 flex size-11 items-center justify-center rounded-lg text-(--f-text) hover:bg-(--f-gray)">
              <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden><path d="M3 6h16M3 11h16M3 16h16" /></svg>
            </button>
            <Logo height={20} />
            <span className="min-w-0 flex-1 truncate text-right text-sm text-(--f-sub)">{path[path.length - 1]}</span>
          </div>

          {/* PC: 경로 헤더 */}
          <header className="hidden h-16 shrink-0 items-center gap-2.5 border-b border-(--f-line) bg-(--f-card) px-8 text-sm leading-[1.6] lg:flex">
            <span className="text-(--f-sub)">여가</span>
            {path.map((c, i) => (
              <span key={`${c}-${i}`} className="flex min-w-0 items-center gap-2.5">
                <span className="text-(--f-mute)">/</span>
                <span className={`truncate ${i === path.length - 1 ? "font-medium text-(--f-text)" : "text-(--f-sub)"}`}>{c}</span>
              </span>
            ))}
            <span className="flex-1" />
            {chip && (
              <span className={`flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-[7px] font-medium ${header?.chipSoon ? "bg-(--f-brand-50) text-(--f-brand)" : "bg-(--f-gray) text-(--f-sub)"}`}>
                <FigmaIcon name="plane" size={16} />
                {chip}
              </span>
            )}
          </header>

          <div className="flex flex-1 flex-col items-stretch lg:flex-row lg:items-start">
            <main id="main-content" className="min-w-0 flex-1 px-5 pb-6 pt-6 lg:pb-10 lg:pl-8 lg:pr-6 lg:pt-7">{children}</main>
            <div ref={setPanelEl} className="shrink-0 px-5 pb-10 empty:hidden lg:px-0 lg:pr-6 lg:pt-7" />
          </div>
        </div>

        {menuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <button type="button" aria-label="메뉴 닫기" className="absolute inset-0 bg-(--f-navy)/50" onClick={() => setOpen(false)} />
            <div className="absolute inset-y-0 left-0 w-[300px] max-w-[84vw]"><Menubar onNavigate={() => setOpen(false)} /></div>
            <button type="button" aria-label="메뉴 닫기" onClick={() => setOpen(false)} className="absolute right-[18px] top-3.5 flex size-11 items-center justify-center rounded-full bg-white text-(--f-text)">
              <FigmaIcon name="close" size={20} />
            </button>
          </div>
        )}
      </div>
    </ShellContext.Provider>
  );
}
