"use client";

// "초대 문구 복사": 단톡방에 붙여 넣을 문구(제목 + 마감일 + 링크)를 클립보드에 넣는다

import { useState } from "react";
import FigmaIcon from "@/components/room/desk/FigmaIcon";
import { btnSecondary } from "@/components/shell/ui";
import { inviteMessage, inviteUrl } from "@/lib/share";
import type { TripRow } from "@/types/db";

export default function CopyInviteButton({ trip }: { trip: Pick<TripRow, "name" | "response_deadline" | "invite_code"> }) {
  const [state, setState] = useState<"" | "done" | "fail">("");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(inviteMessage(trip, inviteUrl(window.location.origin, trip.invite_code)));
      setState("done");
    } catch {
      setState("fail");
    }
    setTimeout(() => setState(""), 2500);
  };
  return (
    <button type="button" onClick={copy} className={`${btnSecondary} w-48`} aria-live="polite">
      <FigmaIcon name={state === "done" ? "check" : "copy"} size={18} />
      {state === "done" ? "복사했어요" : state === "fail" ? "복사하지 못했어요" : "초대 문구 복사"}
    </button>
  );
}
