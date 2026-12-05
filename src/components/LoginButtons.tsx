"use client";

// 소셜 로그인 버튼. 누르면 구글/카카오 로그인 화면으로 갔다가 /auth/callback 으로 돌아온다. (Figma 로그인 버튼: 높이 52)

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Provider = "google" | "kakao";

const PROVIDERS: Record<Provider, { label: string; className: string }> = {
  kakao: { label: "카카오로 시작하기", className: "bg-[#fee500] text-black/85 hover:brightness-95 active:brightness-90" },
  google: { label: "구글로 계속하기", className: "border border-(--f-line) bg-(--f-card) text-(--f-text) hover:bg-(--f-gray)" },
};

export default function LoginButtons({ next }: { next: string }) {
  const [pending, setPending] = useState<Provider | null>(null);
  const [error, setError] = useState("");

  // 로그인 화면으로 갔다가 뒤로 가기로 돌아오면 브라우저가 이 화면을 눌린 상태 그대로 복원한다(bfcache).
  // 화면이 다시 보일 때마다 "이동하는 중…"·잠금을 풀어 다시 누를 수 있게 한다.
  useEffect(() => {
    const supabase = createClient();
    const reset = (e: PageTransitionEvent) => {
      setPending(null);
      // 저장돼 있던 로그인 화면이 복원됐는데 이미 로그인 상태면 메인(또는 초대 주소)으로 보낸다
      if (e.persisted) supabase.auth.getSession().then(({ data }) => { if (data.session) window.location.replace(next); });
    };
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, [next]);

  const login = async (provider: Provider) => {
    setPending(provider);
    setError("");
    const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;
    try {
      // 로그인 화면이 방문 기록에 남지 않게 replace 로 이동한다
      const { data, error } = await createClient().auth.signInWithOAuth({ provider, options: { redirectTo, skipBrowserRedirect: true } });
      if (error || !data.url) throw error ?? new Error("no url");
      window.location.replace(data.url);
    } catch {
      setError("로그인을 시작하지 못했어요. 잠시 후 다시 시도해 주세요.");
      setPending(null);
    }
  };

  const button = (id: Provider) => (
    <button
      type="button"
      onClick={() => login(id)}
      disabled={pending !== null}
      className={`flex h-[52px] w-full items-center justify-center gap-2 rounded-xl px-5 text-[15px] font-bold leading-[1.4] transition disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--f-brand) ${pending !== null && pending !== id ? "opacity-30" : ""} ${PROVIDERS[id].className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- Figma 에서 내려받은 카카오 심볼 */}
      {id === "kakao" && <img src="/login/kakao.svg" alt="" width={20} height={20} />}
      {pending === id ? "이동하는 중…" : PROVIDERS[id].label}
    </button>
  );

  return (
    <div className="flex flex-col gap-2.5">
      {button("kakao")}
      {button("google")}
      {error && <p role="alert" className="text-sm text-(--f-err)">{error}</p>}
    </div>
  );
}
