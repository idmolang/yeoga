"use client";

// 참여자 목록 + 이 방에서 쓸 내 이름 바꾸기 + 나가기/방 삭제

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import FieldError from "@/components/FieldError";
import { useRoomContext } from "@/components/room/RoomContext";
import { cardBox, cardHead } from "@/components/room/desk/ui";
import { btnDanger, btnPrimary, btnSecondary, fieldHint, fieldInput, fieldLabel } from "@/components/shell/ui";
import { deleteTrip, leaveTrip, renameMe } from "@/lib/db";
import { useValidation } from "@/lib/validation";

export default function MembersCard() {
  const { data, me, isHost, supabase, run } = useRoomContext();
  const router = useRouter();
  const v = useValidation("rename");
  const mine = data.members.find((m) => m.user_id === me);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(mine?.display_name ?? "");
  const responded = new Set(data.responses.map((r) => r.user_id));
  const confirmed = data.trip.status === "confirmed";

  const handleRename = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = name.trim();
    const taken = data.members.some((m) => m.user_id !== me && m.display_name === trimmed);
    if (!v.validate(e.currentTarget, { displayName: taken ? "이미 같은 이름의 참여자가 있어요." : undefined })) return;
    if (await run(() => renameMe(supabase, data.trip.id, me, trimmed))) setEditing(false);
  };

  const handleLeave = async () => {
    if (!confirm(`"${data.trip.name}"에서 나갈까요? 내 응답도 함께 사라져요.`)) return;
    if (await run(() => leaveTrip(supabase, data.trip.id, me))) router.push("/");
  };

  const handleDelete = async () => {
    if (!confirm(`"${data.trip.name}" 방을 삭제할까요? 모든 참여자의 응답과 계획이 지워지고 되돌릴 수 없어요.`)) return;
    if (await run(() => deleteTrip(supabase, data.trip.id))) router.push("/");
  };

  const pill = "inline-block whitespace-nowrap rounded-lg px-2 py-[3px] text-xs font-medium leading-normal";

  return (
    <section className={`${cardBox} space-y-4`} aria-label="참여자">
      {cardHead(`참여자 ${data.members.length}명`, "이름 외의 개인정보(연락처, 계좌번호)는 받지 않아요")}
      <ul className="flex flex-wrap gap-2">
        {data.members.map((m) => (
          <li key={m.user_id} className="flex items-center gap-1.5 rounded-xl border border-(--f-line) bg-(--f-bg) py-1.5 pl-1.5 pr-3 text-sm">
            <span className="flex size-7 items-center justify-center rounded-full bg-(--f-brand-50) text-xs font-medium text-(--f-brand)" aria-hidden>
              {m.display_name.slice(0, 1)}
            </span>
            <span className="font-medium text-(--f-text)">{m.display_name}</span>
            {m.user_id === data.trip.host_id && <span className={`${pill} bg-(--f-brand-50) text-(--f-brand)`}>방장</span>}
            {m.user_id === me && <span className={`${pill} bg-(--f-gray) text-(--f-sub)`}>나</span>}
            {!confirmed && responded.has(m.user_id) && <span className={`${pill} bg-(--f-ok-50) text-(--f-ok)`}>응답 완료</span>}
            {confirmed && !m.going && <span className={`${pill} bg-(--f-gray) text-(--f-sub)`}>불참</span>}
          </li>
        ))}
      </ul>

      {editing ? (
        <form noValidate onSubmit={handleRename} onChangeCapture={v.clearOnChange} className="space-y-3 border-t border-(--f-line) pt-4">
          <label className="flex flex-col gap-1.5">
            <span className={fieldLabel}>이 방에서 쓸 내 이름</span>
            <input {...v.field("displayName")} className={fieldInput} required maxLength={10} value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <FieldError id={v.errorId("displayName")} message={v.errors.displayName} />
          <p className={fieldHint}>10자 이내로 적어 주세요.</p>
          <div className="flex gap-2">
            <button type="submit" className={btnPrimary}>저장</button>
            <button type="button" className={btnSecondary} onClick={() => setEditing(false)}>취소</button>
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap items-center gap-2 border-t border-(--f-line) pt-4">
          <button type="button" className={btnSecondary} onClick={() => { setName(mine?.display_name ?? ""); setEditing(true); }}>
            내 이름 바꾸기
          </button>
          {isHost ? (
            <button type="button" className={btnDanger} onClick={handleDelete}>방 삭제</button>
          ) : (
            <button type="button" className={btnDanger} onClick={handleLeave}>방 나가기</button>
          )}
        </div>
      )}
    </section>
  );
}
