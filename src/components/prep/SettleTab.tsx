"use client";

// F-13 정산: 실제 지출로 "누가 누구에게 얼마"를 계산하고 송금 완료를 체크한다 (FRD 10장)
// 계좌번호는 받지 않는다. 송금은 각자 쓰는 앱에서 직접.

import { wonKo } from "@/components/room/desk/format";
import { AddButton, PageTitle, tableCard, tableHead, tableRow } from "@/components/room/desk/ui";
import { useRoomContext } from "@/components/room/RoomContext";
import { h3, muted, subtleBox } from "@/components/styles";
import { upsertRow } from "@/lib/db";
import { settle } from "@/lib/settle";

const won = (n: number) => `${n.toLocaleString("ko-KR")}원`;

export default function SettleTab({ desk, onAddExpense }: { desk?: boolean; onAddExpense?: () => void }) {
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

  const doneCount = result.transfers.filter((t) => isDone(t.from, t.to, t.amount)).length;

  if (desk) {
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
            <span className="w-24">날짜</span>
            <span className="min-w-0 flex-1">내용</span>
            <span className="w-[100px]">낸 사람</span>
            <span className="w-[120px] text-right">금액</span>
          </div>
          {actuals.length === 0 && <p className="border-t border-(--f-line) py-4 text-sm text-(--f-mute)">아직 실제 지출이 없어요. 예산 탭에서 &quot;실제 지출&quot;을 기록하면 정산이 계산돼요.</p>}
          {actuals.map((e) => (
            <div key={e.id} className={tableRow}>
              <span className="w-24">{md(e.created_at)}</span>
              <span className="min-w-0 flex-1">{e.title}</span>
              <span className="w-[100px]">{nameOf(e.paid_by)}</span>
              <span className="w-[120px] text-right">{wonKo(e.amount)}</span>
            </div>
          ))}
        </div>

        <div className={tableCard}>
          <h3 className="flex h-11 items-center text-base font-bold">보낼 돈</h3>
          <div className={tableHead}>
            <span className="min-w-0 flex-1">보내는 사람 → 받는 사람</span>
            <span className="w-[120px] text-right">금액</span>
            <span className="w-20">상태</span>
          </div>
          {result.transfers.length === 0 && <p className="border-t border-(--f-line) py-4 text-sm text-(--f-mute)">정산할 금액이 없어요.</p>}
          {result.transfers.map((t) => {
            const done = isDone(t.from, t.to, t.amount);
            const mine = t.from === me || t.to === me;
            return (
              <div key={`${t.from}-${t.to}-${t.amount}`} className={tableRow}>
                <span className={`min-w-0 flex-1 ${mine ? "font-medium" : ""}`}>{nameOf(t.from)} → {nameOf(t.to)}</span>
                <span className="w-[120px] text-right">{wonKo(t.amount)}</span>
                <span className="w-20">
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

  return (
    <section className="space-y-6">
      {result.total === 0 ? (
        <p className={subtleBox}>아직 실제 지출이 없어요. 예산 탭에서 &quot;실제 지출&quot;을 기록하면 정산이 계산돼요.</p>
      ) : (
        <>
          <div className="settle-total space-y-2">
            <p className="text-sm text-text-secondary">지금까지 쓴 돈</p>
            <p className="text-[32px] font-extrabold leading-tight tracking-[-0.02em]">{won(result.total)}</p>
            <p className="text-sm text-text-secondary">{result.balances.length}명의 지출이에요. 각자 함께 쓴 항목에 따라 부담액이 달라져요.</p>
          </div>
          <div className="space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-[17px] font-bold">보내야 할 돈</h3>
              <span className={muted}>{result.transfers.length === 0 ? "정산할 금액이 없어요" : `${doneCount} / ${result.transfers.length} 완료`}</span>
            </div>
            <ul className="divide-y divide-line rounded-2xl border border-line bg-surface px-5">
              {result.transfers.map((t) => {
                const done = isDone(t.from, t.to, t.amount);
                const mine = t.from === me || t.to === me;
                return (
                  <li key={`${t.from}-${t.to}-${t.amount}`}>
                    <label className={`flex cursor-pointer items-center gap-3 py-4 ${mine ? "font-semibold" : ""}`}>
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface-sunken text-[15px] font-semibold text-text-secondary" aria-hidden>{nameOf(t.from).slice(0, 1)}</span>
                      <input type="checkbox" className="order-last" checked={done} onChange={() => toggle(t.from, t.to, t.amount, !done)} />
                      <span className={`min-w-0 flex-1 ${done ? "text-text-tertiary line-through" : ""}`}>
                        <strong>{nameOf(t.from)}</strong>
                        <span className="block text-sm font-normal text-text-secondary">{nameOf(t.to)}에게 보내요</span>
                      </span>
                      <span className={`shrink-0 font-semibold ${done ? "text-text-tertiary" : ""}`}>{won(t.amount)}</span>
                    </label>
                  </li>
                );
              })}
            </ul>
            <p className={muted}>송금은 각자 쓰는 앱에서 직접 해 주세요. 보낸 뒤 체크하면 모두에게 표시돼요.</p>
          </div>

          <div className="space-y-2">
            <h3 className={h3}>사람별 내역 (실제 지출 {won(result.total)})</h3>
            <div className="overflow-hidden rounded-2xl border border-line">
              <table className="w-full text-sm">
                <thead className="bg-surface-sunken text-xs text-text-tertiary">
                  <tr>
                    <th scope="col" className="px-3 py-2 text-left font-medium">이름</th>
                    <th scope="col" className="px-2 py-2 text-right font-medium">낸 돈</th>
                    <th scope="col" className="px-2 py-2 text-right font-medium">부담액</th>
                    <th scope="col" className="px-3 py-2 text-right font-medium">차액</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line bg-surface">
                  {result.balances.map((b) => (
                    <tr key={b.userId}>
                      <th scope="row" className="px-3 py-2 text-left font-medium">{nameOf(b.userId)}</th>
                      <td className="px-2 py-2 text-right">{b.paid.toLocaleString("ko-KR")}</td>
                      <td className="px-2 py-2 text-right">{b.owed.toLocaleString("ko-KR")}</td>
                      <td className={`px-3 py-2 text-right font-semibold ${b.diff > 0 ? "text-brand-text" : b.diff < 0 ? "text-red-600 dark:text-red-400" : ""}`}>
                        {b.diff > 0 ? "+" : ""}
                        {b.diff.toLocaleString("ko-KR")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className={muted}>차액이 +면 받을 사람, −면 보낼 사람이에요. 1원 단위 나머지는 결제한 사람이 부담해요.</p>
          </div>
        </>
      )}
    </section>
  );
}
