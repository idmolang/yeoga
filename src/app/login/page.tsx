// 로그인: 구글·카카오 소셜 로그인. ?next= 로 로그인 후 돌아갈 주소를 받는다 (초대 링크 등)

import Link from "next/link";
import { redirect } from "next/navigation";
import TripArtwork from "@/components/TripArtwork";
import LoginButtons from "@/components/LoginButtons";
import { safeNext } from "@/lib/auth";
import { getUser } from "@/lib/supabase/server";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const next = safeNext(typeof params.next === "string" ? params.next : null);
  const error = typeof params.error === "string" ? params.error : "";

  if (await getUser()) redirect(next);

  return (
    <div className="login-view">
      <span className="eyebrow">친구들과 떠나는 진짜 여행</span>
      <h1>여행 얘기,<br /><em>이번엔 끝까지 가요.</em></h1>
      <p>{next.startsWith("/t/") ? "친구가 기다리고 있어요. 로그인하면 초대받은 여행으로 돌아가요." : "날짜부터 정산까지, 친구들과 함께 준비해요."}</p>
      <TripArtwork className="login-art" />
      {error && (
        <p role="alert" className="flex gap-2 rounded-2xl border border-(--error) bg-surface px-4 py-3 text-[15px] leading-[1.55] text-(--error)">
          <span aria-hidden>⚠</span>
          {error}
        </p>
      )}
      <div className="login-actions">
        {process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ? (
          <LoginButtons next={next}>
            <p className="py-1 text-center">
              <Link href="/privacy" className="text-sm font-semibold text-text-secondary underline">
                개인정보 처리 안내
              </Link>
            </p>
          </LoginButtons>
        ) : (
          <p role="status" className="rounded-2xl bg-surface-sunken p-4 text-sm text-text-secondary">
            로그인 연결을 준비하고 있어요. 서비스 연결 설정이 완료되면 여행을 시작할 수 있어요.
          </p>
        )}
      </div>
    </div>
  );
}
