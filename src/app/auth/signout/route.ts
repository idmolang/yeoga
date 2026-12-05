// 로그아웃 (POST 만 받는다: 링크 미리보기 등이 GET 으로 실수로 로그아웃시키지 않게)
// Supabase signOut 은 서버 호출이 실패하면(네트워크 오류 등) 쿠키를 지우지 않고 끝난다.
// 그러면 화면은 로그아웃된 것처럼 보여도 쿠키가 남아 다음 요청에서 다시 로그인 상태가 된다.
// 그래서 결과와 상관없이 로그인 쿠키(sb-*)를 응답에서 직접 모두 지운다.

import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  await supabase.auth.signOut().catch(() => {});

  const response = NextResponse.redirect(new URL("/", request.nextUrl.origin), { status: 303 });
  for (const { name } of request.cookies.getAll()) {
    if (name.startsWith("sb-")) response.cookies.set(name, "", { path: "/", maxAge: 0, sameSite: "lax" });
  }
  response.headers.set("Cache-Control", "no-store");
  return response;
}
