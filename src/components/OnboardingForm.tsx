"use client";

// 온보딩 폼: 이름(기본값 소셜 닉네임) + 개인정보 안내 동의 (Figma 남은 화면 v2 / 첫 로그인 온보딩)

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";
import FieldError from "@/components/FieldError";
import FigmaIcon from "@/components/room/desk/FigmaIcon";
import PrivacyPanel from "@/components/shell/PrivacyPanel";
import SetHeader from "@/components/shell/SetHeader";
import { btnPrimaryL, fieldHint, fieldInput, fieldLabel } from "@/components/shell/ui";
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
  const [agreed, setAgreed] = useState(false);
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
    <div className="flex max-w-[640px] flex-col gap-6">
      <SetHeader crumbs={["처음 설정"]} />
      <form noValidate onSubmit={handleSubmit} onChangeCapture={v.clearOnChange} className="flex flex-col gap-5 rounded-2xl border border-(--f-line) bg-(--f-card) p-[21px] lg:p-8">
        <div className="flex flex-col gap-1">
          <h1 className="text-[28px] font-bold leading-[1.4] tracking-[-0.02em]">친구들에게 이렇게 보여요</h1>
          <p className="text-sm leading-[1.6] text-(--f-sub)">로그인한 계정에서 가져온 이름이에요. 친구들이 알아볼 수 있게 바꿔도 돼요.</p>
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="onb-name" className={fieldLabel}>닉네임</label>
          <span className="flex items-center gap-3">
            {avatarUrl && (
              // eslint-disable-next-line @next/next/no-img-element -- 소셜 계정의 외부 프로필 사진
              <img src={avatarUrl} alt="" referrerPolicy="no-referrer" className="size-12 shrink-0 rounded-full bg-(--f-gray) object-cover" />
            )}
            <input id="onb-name" {...v.field("name")} type="text" className={fieldInput} required maxLength={10} value={name} onChange={(e) => setName(e.target.value)} />
          </span>
          <FieldError id={v.errorId("name")} message={v.errors.name} />
          <p className={fieldHint}>1~10자. 나중에 내 정보에서 바꿀 수 있어요.</p>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-3 rounded-xl bg-(--f-gray) px-3.5 py-3">
            <label className="relative flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-sm leading-[1.6]">
              <input {...v.field("consent")} type="checkbox" required className="peer sr-only" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} data-msg-required="동의해야 시작할 수 있어요." />
              <span className={`flex size-6 shrink-0 items-center justify-center rounded-md border-[1.5px] text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-(--f-brand) ${agreed ? "border-(--f-brand) bg-(--f-brand)" : "border-(--f-line) bg-(--f-card)"}`}>
                {agreed && <FigmaIcon name="check" size={16} />}
              </span>
              <span className="min-w-0 flex-1">[필수] 개인정보 수집·이용에 동의해요</span>
            </label>
            <Link href="/privacy" target="_blank" className="shrink-0 text-xs text-(--f-sub) underline">보기</Link>
          </div>
          <FieldError id={v.errorId("consent")} message={v.errors.consent} />
        </div>

        {error && <p role="alert" className="text-sm text-(--f-err)">{error}</p>}
        <button type="submit" disabled={pending} className={`${btnPrimaryL} w-full`}>
          {pending ? "저장하는 중…" : "시작하기"}
        </button>
      </form>

      <PrivacyPanel inline />
    </div>
  );
}
