"use client";

// 소셜 로그인 버튼. 누르면 구글/카카오 로그인 화면으로 갔다가 /auth/callback 으로 돌아온다.
// 주요 로그인 → 다른 로그인 → 개인정보 안내

import { useState, type ReactNode } from "react";
import { createClient } from "@/lib/supabase/client";

type Provider = "google" | "kakao";

const PROVIDERS: Record<Provider, { label: string; className: string }> = {
  google: { label: "구글로 계속하기", className: "bg-surface-sunken text-foreground hover:bg-line active:bg-line" },
  kakao: { label: "카카오로 시작하기", className: "bg-[#FEE500] text-[#191919] hover:brightness-95 active:brightness-90" },
};

export default function LoginButtons({ next, children }: { next: string; children?: ReactNode }) {
  const [pending, setPending] = useState<Provider | null>(null);
  const [error, setError] = useState("");

  const login = async (provider: Provider) => {
    setPending(provider);
    setError("");
    const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;
    try {
    const { error } = await createClient().auth.signInWithOAuth({ provider, options: { redirectTo } });
    if (error) throw error;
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
      className={`flex h-14 w-full items-center justify-center rounded-xl px-5 text-base font-semibold transition-colors duration-(--dur-fast) ease-(--ease) disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 ${pending !== null && pending !== id ? "opacity-30" : ""} ${PROVIDERS[id].className}`}
    >
      {pending === id ? "이동하는 중…" : PROVIDERS[id].label}
    </button>
  );

  return (
    <div className="space-y-3">
      {button("kakao")}
      {button("google")}
      {children}
      {error && (
        <p role="alert" className="text-sm text-(--error)">
          {error}
        </p>
      )}
    </div>
  );
}
