"use client";

// PC 응답 현황 (Figma 방장 / 응답 현황): 참여자별 응답 여부·응답 시각 표
// 이름 바꾸기·방 나가기는 기존 MembersCard 를 표 아래에 그대로 둔다.

import { useState } from "react";
import { cardBox, PageTitle } from "@/components/room/desk/ui";
import MembersCard from "@/components/room/MembersCard";
import { useRoomContext } from "@/components/room/RoomContext";
import { secondaryButton } from "@/components/styles";
import type { Coordination } from "@/lib/coordinate";
import { exportRoomToExcel } from "@/lib/excel";
import { responsesOpen } from "@/lib/stage";

const stamp = (iso: string) => {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getMonth() + 1}월 ${d.getDate()}일 ${p(d.getHours())}:${p(d.getMinutes())}`;
};

const pill = "inline-block whitespace-nowrap rounded-lg px-2 py-[3px] text-xs font-medium leading-normal";

export default function DeskMembers({ c }: { c: Coordination }) {
  const { data } = useRoomContext();
  const [excelError, setExcelError] = useState("");
  const { trip } = data;
  const closed = trip.status === "closed" || (trip.status === "collecting" && !responsesOpen(trip));
  const at = new Map(data.responses.map((r) => [r.user_id, r.updated_at]));

  return (
    <>
      <PageTitle
        title="응답 현황"
        sub={`${c.memberCount}명 중 ${c.responseCount}명이 응답했어요.${closed ? " 응답을 마감해서 지금은 새 응답을 받지 않아요." : ""}`}
      />
      <section className={`${cardBox} lg:px-6 lg:py-4`} aria-label="참여자 응답 현황">
        <table className="block w-full text-left text-sm lg:table">
          <thead className="hidden lg:table-header-group">
            <tr className="border-b border-(--f-line) text-xs font-normal text-(--f-mute)">
              <th className="w-[38%] py-3 font-normal">이름</th>
              <th className="w-[26%] py-3 font-normal">응답 여부</th>
              <th className="py-3 font-normal">응답 시각</th>
            </tr>
          </thead>
          <tbody className="block lg:table-row-group">
            {data.members.map((m) => {
              const t = at.get(m.user_id);
              return (
                <tr key={m.user_id} className="mt-2 block space-y-1.5 rounded-xl border border-(--f-line) bg-(--f-bg) p-3.5 first:mt-0 lg:table-row lg:space-y-0 lg:rounded-none lg:border-0 lg:border-b lg:bg-transparent lg:p-0 lg:last:border-0">
                  <td className="block lg:table-cell lg:py-3">
                    <span className="flex items-center gap-2.5">
                      <span className="flex size-8 items-center justify-center rounded-full bg-(--f-brand-50) text-xs font-medium text-(--f-brand)" aria-hidden>
                        {m.display_name.slice(0, 1)}
                      </span>
                      <span className="font-medium">{m.display_name}</span>
                      {m.user_id === trip.host_id && <span className={`${pill} bg-(--f-brand-50) text-(--f-brand)`}>방장</span>}
                    </span>
                  </td>
                  <td className="block lg:table-cell lg:py-3">
                    {t ? <span className={`${pill} bg-(--f-ok-50) text-(--f-ok)`}>응답 완료</span> : <span className={`${pill} bg-(--f-gray) text-(--f-sub)`}>미응답</span>}
                  </td>
                  <td className="block text-(--f-text) lg:table-cell lg:py-3">{t ? stamp(t) : <span className="text-(--f-mute)">—</span>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
      <MembersCard />
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className={secondaryButton} onClick={() => exportRoomToExcel(data).then(() => setExcelError("")).catch(() => setExcelError("엑셀 파일을 만들지 못했어요."))}>엑셀로 다운로드</button>
        {excelError && <p role="alert" className="text-sm text-(--f-err)">{excelError}</p>}
      </div>
    </>
  );
}
