"use client";

// 내 정보: 여가에서 쓸 이름 수정. 새로 만드는 방·참여할 방의 기본 이름이 되고, 이미 참여한 방의 이름은 그대로예요.

import { useRouter } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";
import FieldError from "@/components/FieldError";
import BottomCTA from "@/components/BottomCTA";
import { fieldLabel, input, muted, primaryButtonXl } from "@/components/styles";
import { errorMessage, renameProfile } from "@/lib/db";
import { createClient } from "@/lib/supabase/client";
import { useValidation } from "@/lib/validation";

export default function ProfileForm({ userId, name, avatarUrl }: { userId: string; name: string; avatarUrl: string | null }) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const v = useValidation("profile");
  const [value, setValue] = useState(name);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setMessage("");
    setError("");
    if (!v.validate(e.currentTarget)) return;
    setPending(true);
    try {
      await renameProfile(supabase, userId, value.trim());
      setValue(value.trim());
      setMessage("저장했어요.");
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
    }
    setPending(false);
  };

  return (
    <form noValidate onSubmit={handleSubmit} onChangeCapture={v.clearOnChange} className="space-y-5" aria-label="내 정보">
      <div className="flex items-center gap-4">
        {avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- 소셜 계정의 외부 프로필 사진
          <img src={avatarUrl} alt="" referrerPolicy="no-referrer" className="size-16 shrink-0 rounded-full bg-line object-cover" />
        ) : (
          <span className="flex size-16 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xl font-semibold text-brand-text" aria-hidden>
            {name.slice(0, 1)}
          </span>
        )}
        <div className="min-w-0">
          <p className="truncate text-xl font-bold">{name}</p>
          <p className={muted}>소셜 계정으로 로그인했어요</p>
        </div>
      </div>
      <div className="space-y-2">
        <label className="block space-y-2">
          <span className={fieldLabel}>표시 이름</span>
          <input {...v.field("name")} type="text" className={input} required maxLength={10} value={value} onChange={(e) => setValue(e.target.value)} />
        </label>
        <FieldError id={v.errorId("name")} message={v.errors.name} />
        <p className={muted}>1~10자. 이미 참여한 방의 이름은 방 안에서 바꿔요.</p>
      </div>
      {message && <p role="status" className="text-sm font-semibold text-brand-text">{message}</p>}
      {error && <p role="alert" className="text-sm text-(--error)">{error}</p>}
      <BottomCTA note="이름을 바꾸면 저장 버튼이 켜져요">
        <button type="submit" disabled={pending || value.trim() === name} className={`${primaryButtonXl} w-full`}>
          {pending ? "저장하는 중…" : "저장"}
        </button>
      </BottomCTA>
    </form>
  );
}
