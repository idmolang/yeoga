// Next.js 16 proxy (예전 이름 middleware): 페이지를 그리기 전에 로그인 세션을 갱신한다.
// 액세스 토큰이 만료됐으면 여기서 새 토큰을 받아 쿠키에 다시 써 준다.

import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const PROTECTED = ["/new", "/me", "/onboarding", "/t"];

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) return response;

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );

  // 토큰이 만료됐으면 여기서 갱신해 쿠키에 쓴다 (결과는 쓰지 않음).
  // getClaims 는 서명 키가 비대칭이면 서버 안에서 검증해 Auth 서버 왕복이 없다. 진짜 로그인 확인은 화면의 getUser 가 한 번 한다.
  const { data } = await supabase.auth.getClaims();

  // 로그인이 필요한 화면에 로그인 없이 오면, 화면을 그리기 전에 바로 로그인으로 보낸다(307).
  // 화면 안에서 redirect 하면 불러오는 중 화면이 먼저 스트리밍된 뒤 브라우저에서 한 번 더 이동하게 된다.
  const { pathname, search } = request.nextUrl;
  if (!data?.claims && PROTECTED.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    const login = new URL("/login", request.url);
    login.searchParams.set("next", pathname + search);
    const redirect = NextResponse.redirect(login);
    response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
    return redirect;
  }
  return response;
}

export const config = {
  // 정적 파일·이미지·헬스체크(크론·외부 모니터링용, 로그인과 무관)는 건너뛴다
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icon.svg|api/health|api/holidays|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
