"use client";

// 온보딩 폼: 이름(기본값 소셜 닉네임) + 개인정보 안내 동의

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";
import FieldError from "@/components/FieldError";
import BottomCTA from "@/components/BottomCTA";
import { fieldLabel, input, muted, primaryButtonXl } from "@/components/styles";
import { createProfile, errorMessage } from "@/lib/db";
import { createClient } from "@/lib/supabase/client";
import { useValidation } from "@/lib/validation";

export default function OnboardingForm({
  userId,
  defaultName,
  avatarUrl,
  next,
}: {
  userId: string;
  defaultName: string;
  avatarUrl: string | null;
  next: string;
}) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const v = useValidation("onboarding");
  const [name, setName] = useState(defaultName);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!v.validate(e.currentTarget)) return;
    setPending(true);
    setError("");
    try {
      await createProfile(supabase, userId, name.trim(), avatarUrl);
    } catch (err) {
      // 이미 온보딩을 마친 경우(다른 탭 등)에는 그냥 넘어간다
      if ((err as { code?: string }).code !== "23505") {
        setError(errorMessage(err));
        setPending(false);
        return;
      }
    }
    router.replace(next);
    router.refresh();
  };

  return (
    <form noValidate onSubmit={handleSubmit} onChangeCapture={v.clearOnChange} className="space-y-6">
      <div className="space-y-1">
        <label className="block space-y-1">
          <span className={fieldLabel}>표시 이름</span>
          <span className="flex items-center gap-3">
            {avatarUrl && (
              // eslint-disable-next-line @next/next/no-img-element -- 소셜 계정의 외부 프로필 사진
              <img src={avatarUrl} alt="" referrerPolicy="no-referrer" className="size-11 shrink-0 rounded-full bg-line object-cover" />
            )}
            <input
              {...v.field("name")}
              type="text"
              className={input}
              required
              maxLength={10}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </span>
        </label>
        <FieldError id={v.errorId("name")} message={v.errors.name} />
        <p className={muted}>1~10자. 나중에 내 정보에서 바꿀 수 있어요.</p>
      </div>

      <div className="space-y-1">
        <div className="space-y-4 rounded-2xl border border-line bg-surface p-5">
          <label className="flex cursor-pointer items-center gap-3 text-[15px]">
            <input {...v.field("consent")} type="checkbox" required data-msg-required="동의해야 시작할 수 있어요." />
            <span className="flex-1 text-text-secondary">필수 · 개인정보 수집·이용 동의</span>
            <Link href="/privacy" target="_blank" className="text-sm text-text-secondary underline">보기</Link>
          </label>
        </div>
        <FieldError id={v.errorId("consent")} message={v.errors.consent} />
      </div>
      <p className={muted}>닉네임과 프로필 사진만 저장해요. 탈퇴하면 바로 지워요.</p>

      {error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
      <BottomCTA>
        <button type="submit" disabled={pending} className={`w-full ${primaryButtonXl}`}>
          {pending ? "저장하는 중…" : "시작하기"}
        </button>
      </BottomCTA>
    </form>
  );
}
