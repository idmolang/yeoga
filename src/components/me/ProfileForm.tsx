"use client";

// 내 정보 > 일반: 여가에서 쓸 이름 수정. 새로 만드는 방·참여할 방의 기본 이름이 되고, 이미 참여한 방의 이름은 그대로예요.

import { useRouter } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";
import FieldError from "@/components/FieldError";
import { btnPrimary, fieldHint, fieldInput } from "@/components/shell/ui";
import SettingCard from "@/components/me/SettingCard";
import { errorMessage, renameProfile } from "@/lib/db";
import { createClient } from "@/lib/supabase/client";
import { useValidation } from "@/lib/validation";

export default function ProfileForm({ userId, name }: { userId: string; name: string }) {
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
    <form noValidate onSubmit={handleSubmit} onChangeCapture={v.clearOnChange} aria-label="표시 이름">
      <SettingCard
        title="표시 이름"
        desc="새로 만들거나 참여하는 여행방에서 쓸 기본 이름이에요. 이미 참여한 방의 이름은 그대로예요."
        footer={
          <>
            <p className={`flex-1 ${message ? "font-medium text-(--f-brand)" : error ? "text-(--f-err)" : fieldHint}`} role={error ? "alert" : "status"}>{message || error || "1~10자로 적어 주세요."}</p>
            <button type="submit" disabled={pending || value.trim() === name} className={`${btnPrimary} w-24`}>{pending ? "저장 중…" : "저장"}</button>
          </>
        }
      >
        <input {...v.field("name")} aria-label="표시 이름" type="text" className={fieldInput} required maxLength={10} value={value} onChange={(e) => setValue(e.target.value)} />
        <FieldError id={v.errorId("name")} message={v.errors.name} />
      </SettingCard>
    </form>
  );
}
