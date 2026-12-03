"use client";

// 회원 탈퇴: 내가 방장인 방마다 "방장 넘기기" 또는 "방 삭제"를 고르게 하고, 마지막으로 한 번 더 확인받는다.

import { useRouter } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";
import FieldError from "@/components/FieldError";
import FigmaIcon from "@/components/room/desk/FigmaIcon";
import SettingCard from "@/components/me/SettingCard";
import { btnDanger, fieldHint, fieldInput, fieldLabel } from "@/components/shell/ui";
import { deleteAccount, errorMessage } from "@/lib/db";
import { createClient } from "@/lib/supabase/client";
import { useValidation } from "@/lib/validation";

export interface HostedTrip {
  id: string;
  name: string;
  others: { userId: string; name: string }[];
}

const DELETE = "delete";
const PASS = "pass";

export default function WithdrawSection({ hosted }: { hosted: HostedTrip[] }) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const v = useValidation("withdraw");
  // 방마다 고른 처리: 삭제 / 넘기기 (참여자가 없으면 삭제뿐이라 미리 정해 둔다)
  const [mode, setMode] = useState<Record<string, string>>(() => Object.fromEntries(hosted.filter((t) => t.others.length === 0).map((t) => [t.id, DELETE])));
  const [newHost, setNewHost] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  const choices = Object.fromEntries(hosted.map((t) => [t.id, mode[t.id] === DELETE ? DELETE : mode[t.id] === PASS ? (newHost[t.id] ?? "") : ""]));
  const allChosen = hosted.every((t) => choices[t.id]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!v.validate(e.currentTarget)) return;
    if (!allChosen) return setError("모든 방을 골라야 탈퇴할 수 있어요.");
    const deleting = hosted.filter((t) => choices[t.id] === DELETE).map((t) => t.name);
    const lines = ["정말 탈퇴할까요? 되돌릴 수 없어요."];
    if (deleting.length > 0) lines.push(`삭제되는 방: ${deleting.join(", ")}`);
    if (!confirm(lines.join("\n"))) return;

    setPending(true);
    setError("");
    try {
      await deleteAccount(supabase, choices);
    } catch (err) {
      setError(errorMessage(err));
      setPending(false);
      return;
    }
    await supabase.auth.signOut({ scope: "local" }).catch(() => {});
    router.replace("/");
    router.refresh();
  };

  const optionCls = (on: boolean, disabled?: boolean) =>
    `flex h-14 min-w-0 flex-1 items-center gap-2 rounded-xl px-4 text-sm font-medium leading-[1.6] ${disabled ? "cursor-not-allowed opacity-40" : "cursor-pointer"} ${on ? "border-[1.5px] border-(--f-brand) bg-(--f-brand-50) text-(--f-brand)" : "border border-(--f-line) bg-(--f-card)"} focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-(--f-brand)`;

  return (
    <form noValidate onSubmit={handleSubmit} onChangeCapture={v.clearOnChange} aria-label="회원 탈퇴">
      <SettingCard
        title="회원 탈퇴"
        desc="탈퇴하면 닉네임, 프로필 사진, 내가 남긴 응답이 바로 지워지고 되돌릴 수 없어요. 내가 방장인 여행방은 어떻게 할지 먼저 골라 주세요."
        footer={
          <>
            <p role={error ? "alert" : undefined} className={`flex-1 ${error ? "text-xs text-(--f-err)" : fieldHint}`}>
              {error || (hosted.length === 0 ? "탈퇴하면 바로 지워져요." : allChosen ? "모든 방을 골랐어요." : "모든 방을 골라야 탈퇴할 수 있어요.")}
            </p>
            <button type="submit" disabled={pending || !allChosen} className={`${btnDanger} w-[150px]`}>{pending ? "탈퇴하는 중…" : "탈퇴하기"}</button>
          </>
        }
      >
        {hosted.map((t) => {
          const solo = t.others.length === 0;
          const m = mode[t.id];
          return (
            <fieldset key={t.id} className="flex flex-col gap-3 pt-2">
              <legend className="sr-only">{t.name}</legend>
              <div className="flex items-center gap-2 text-sm leading-[1.6]">
                <span className="min-w-0 flex-1 truncate font-bold">{t.name}</span>
                <span className="text-xs text-(--f-mute)">{solo ? "1명 (나만 있어요)" : `${t.others.length + 1}명`}</span>
              </div>
              <div className="flex gap-3">
                <label className={optionCls(m === PASS, solo)}>
                  <input type="radio" className="sr-only" name={`mode-${t.id}`} disabled={solo} checked={m === PASS} onChange={() => setMode((p) => ({ ...p, [t.id]: PASS }))} />
                  {m === PASS && <FigmaIcon name="check" size={16} />}방장 넘기기
                </label>
                <label className={optionCls(m === DELETE)}>
                  <input type="radio" className="sr-only" name={`mode-${t.id}`} checked={m === DELETE} onChange={() => setMode((p) => ({ ...p, [t.id]: DELETE }))} />
                  {m === DELETE && <FigmaIcon name="check" size={16} />}방 삭제
                </label>
              </div>
              {m === PASS && (
                <div className="flex flex-col gap-2">
                  <label htmlFor={`newhost-${t.id}`} className={fieldLabel}>새 방장</label>
                  <select id={`newhost-${t.id}`} {...v.field(`trip-${t.id}`)} className={fieldInput} required data-msg-required="새 방장을 골라 주세요." value={newHost[t.id] ?? ""} onChange={(e) => setNewHost((p) => ({ ...p, [t.id]: e.target.value }))}>
                    <option value="" disabled>선택</option>
                    {t.others.map((o) => <option key={o.userId} value={o.userId}>{o.name}</option>)}
                  </select>
                  <FieldError id={v.errorId(`trip-${t.id}`)} message={v.errors[`trip-${t.id}`]} />
                </div>
              )}
              {m === DELETE && <p className={fieldHint}>{solo ? "다른 참여자가 없어서 방 삭제만 고를 수 있어요." : "방을 지우면 참여자 모두의 응답과 준비 내용도 함께 지워져요."}</p>}
            </fieldset>
          );
        })}
        {hosted.length === 0 && <p className="text-sm leading-[1.6] text-(--f-sub)">내가 방장인 여행방이 없어요. 바로 탈퇴할 수 있어요.</p>}
      </SettingCard>
    </form>
  );
}
