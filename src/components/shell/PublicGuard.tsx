"use client";

// 로그인 전 틀(layout 의 로그인 전 분기) 안에서 화면을 옮길 때의 안전장치.
// 최상위 layout 은 로그인 여부로 틀(앱 틀 / 로그인 전 틀)을 고르는데, 앱 안 이동에서는 layout 을 다시 그리지 않는다.
// 그래서 이동 중에 로그인 상태가 바뀌면(예: /login 이 이미 로그인한 사용자를 /new 로 보냄) 앱 화면이 로그인 전 틀에 그려져
// 메뉴바·패널·색이 빠진 채로 보인다. 그럴 때는 주소를 새로 불러와 서버가 맞는 틀을 고르게 한다.

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { createClient } from "@/lib/supabase/client";

const PUBLIC = new Set(["/login", "/privacy"]);

export default function PublicGuard() {
  const pathname = usePathname();
  const first = useRef(true);

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (pathname === "/") {
      // 메인은 로그인 전(랜딩)·후(홈) 둘 다 있다: 로그인 쿠키가 생겼으면 앱 틀로 다시 불러온다
      createClient().auth.getSession().then(({ data }) => { if (data.session) window.location.reload(); });
      return;
    }
    if (!PUBLIC.has(pathname)) window.location.reload();
  }, [pathname]);

  return null;
}
