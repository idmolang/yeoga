"use client";

// F-13 정산: 실제 지출로 "누가 누구에게 얼마"를 계산하고 송금 완료를 체크한다 (FRD 10장)
// 계좌번호는 받지 않는다. 송금은 각자 쓰는 앱에서 직접.

import { wonKo } from "@/components/room/desk/format";
import { AddButton, PageTitle, tableCard, tableHead, tableRow } from "@/components/room/desk/ui";
import { useRoomContext } from "@/components/room/RoomContext";
import { upsertRow } from "@/lib/db";
import { settle } from "@/lib/settle";

export default function SettleTab({ onAddExpense }: { onAddExpense?: () => void }) {
  const { data, supabase, run, going, nameOf, me } = useRoomContext();
  const { trip, expenses, settlements } = data;
  const result = settle(expenses, going.map((m) => m.user_id));

  // 계산 결과와 (보내는 사람, 받는 사람, 금액)이 같은 체크만 유효. 지출이 바뀌면 자연히 풀린다
  const isDone = (from: string, to: string, amount: number) =>
    settlements.some((s) => s.from_id === from && s.to_id === to && s.amount === amount && s.done);

  const toggle = (from: string, to: string, amount: number, done: boolean) =>
    run(() =>
      upsertRow(supabase, "settlements", { trip_id: trip.id, from_id: from, to_id: to, amount, done }, "trip_id,from_id,to_id,amount"),
    );

  const actuals = expenses.filter((e) => e.kind === "actual");
  const md = (iso: string) => `${new Date(iso).getMonth() + 1}.${new Date(iso).getDate()}`;
  return (
    <section className="space-y-6">
      <PageTitle
        title="정산"
        sub={`지금까지 ${wonKo(result.total)} · ${going.length}명이 나누면 1인 ${wonKo(result.total / Math.max(going.length, 1))}`}
        action={onAddExpense && <AddButton label="쓴 돈 적기" onClick={onAddExpense} />}
      />
      <div className={tableCard}>
        <h3 className="flex h-11 items-center text-base font-bold">쓴 돈</h3>
        <div className={tableHead}>
          <span className="lg:w-24">날짜</span>
          <span className="min-w-0 flex-1">내용</span>
          <span className="w-[100px]">낸 사람</span>
          <span className="w-[120px] lg:text-right">금액</span>
        </div>
        {actuals.length === 0 && <p className="border-t border-(--f-line) py-4 text-sm text-(--f-mute)">아직 실제 지출이 없어요. 예산 탭에서 &quot;실제 지출&quot;을 기록하면 정산이 계산돼요.</p>}
        {actuals.map((e) => (
          <div key={e.id} className={tableRow}>
            <span className="text-xs text-(--f-mute) lg:w-24 lg:text-sm lg:text-(--f-text)">{md(e.created_at)}</span>
            <span className="min-w-0 flex-1">{e.title}</span>
            <span className="w-[100px]">{nameOf(e.paid_by)}</span>
            <span className="w-[120px] lg:text-right">{wonKo(e.amount)}</span>
          </div>
        ))}
      </div>

      <div className={tableCard}>
        <h3 className="flex h-11 items-center text-base font-bold">보낼 돈</h3>
        <div className={tableHead}>
          <span className="min-w-0 flex-1">보내는 사람 → 받는 사람</span>
          <span className="w-[120px] lg:text-right">금액</span>
          <span className="lg:w-20">상태</span>
        </div>
        {result.transfers.length === 0 && <p className="border-t border-(--f-line) py-4 text-sm text-(--f-mute)">정산할 금액이 없어요.</p>}
        {result.transfers.map((t) => {
          const done = isDone(t.from, t.to, t.amount);
          const mine = t.from === me || t.to === me;
          return (
            <div key={`${t.from}-${t.to}-${t.amount}`} className={tableRow}>
              <span className={`min-w-0 flex-1 ${mine ? "font-medium" : ""}`}>{nameOf(t.from)} → {nameOf(t.to)}</span>
              <span className="w-[120px] lg:text-right">{wonKo(t.amount)}</span>
              <span className="lg:w-20">
                <button
                  type="button"
                  onClick={() => toggle(t.from, t.to, t.amount, !done)}
                  aria-pressed={done}
                  aria-label={`${nameOf(t.from)}에서 ${nameOf(t.to)}에게 ${done ? "보냄 취소" : "보냄 표시"}`}
                  className={`rounded-lg px-2 py-[3px] text-xs font-medium leading-normal ${done ? "bg-(--f-ok-50) text-(--f-ok)" : "bg-(--f-gray) text-(--f-sub)"}`}
                >
                  {done ? "보냄" : "대기"}
                </button>
              </span>
            </div>
          );
        })}
      </div>
      <p className="text-xs text-(--f-mute)">계좌 정보는 저장하지 않아요. 송금은 각자 쓰는 앱으로 해 주세요.</p>
    </section>
  );
}
