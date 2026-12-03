// 로그인: 구글·카카오 소셜 로그인. ?next= 로 로그인 후 돌아갈 주소를 받는다 (초대 링크 등)
// 초대 링크로 왔어도 로그인 전에는 방 이름·방장을 보여 주지 않는다(DB 공개 범위를 바꾸지 않기 위해 일반 문구만 쓴다).

import { redirect } from "next/navigation";
import LoginScreen from "@/components/LoginScreen";
import { safeNext } from "@/lib/auth";
import { getUser } from "@/lib/supabase/server";

export const metadata = { title: "로그인" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const next = safeNext(typeof params.next === "string" ? params.next : null);
  const error = typeof params.error === "string" ? params.error : "";

  if (await getUser()) redirect(next);

  return <LoginScreen next={next} error={error} ready={Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)} />;
}
