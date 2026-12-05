"use client";

// F-12 예산·지출: 예산과 실제 지출을 추가·삭제하고, 실제 지출에는 결제한 사람·함께 쓴 사람을 기록한다.
// 카테고리별 예산 대비 실제 지출, 총액·1인당 금액을 보여준다. (v0.1 BudgetTab을 DB 버전으로)

import { useState, type FormEvent } from "react";
import AddPanel from "@/components/AddPanel";
import FieldError from "@/components/FieldError";
import { wonKo } from "@/components/room/desk/format";
import { AddButton, choiceBox, openAdd, PageTitle, TrashButton, tableCard, tableHead, tableRow } from "@/components/room/desk/ui";
import { useRoomContext } from "@/components/room/RoomContext";
import { btnPrimary, fieldInput, fieldLabel } from "@/components/shell/ui";
import { summarizeBudget } from "@/lib/budget";
import { deleteRow, insertRow } from "@/lib/db";
import { BUDGET_CATEGORIES, sortExpenses } from "@/lib/sort";
import { useValidation } from "@/lib/validation";
import type { ExpenseRow } from "@/types/db";
import { LABELS, type BudgetCategory } from "@/types/trip";

type Kind = ExpenseRow["kind"];
const KIND_LABEL: Record<Kind, string> = { plan: "예산", actual: "실제 지출" };
const won = (n: number) => `${n.toLocaleString("ko-KR")}원`;

export default function BudgetTab() {
  const { data, supabase, run, going, me, nameOf } = useRoomContext();
  const { trip, expenses } = data;
  const v = useValidation("expense");
  const everyone = going.map((m) => m.user_id);
  const empty = () => ({
    title: "",
    category: "" as BudgetCategory | "",
    amount: "",
    kind: "actual" as Kind,
    paidBy: everyone.includes(me) ? me : "",
    sharedWith: new Set(everyone), // 함께 쓴 사람 기본값: 참여 인원 전원
  });
  const [form, setForm] = useState(empty);
  const summary = summarizeBudget(expenses, going.length);
  const set = <K extends keyof ReturnType<typeof empty>>(key: K, value: ReturnType<typeof empty>[K]) => setForm((p) => ({ ...p, [key]: value }));
  const toggleShare = (id: string) => {
    const next = new Set(form.sharedWith);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    set("sharedWith", next);
    v.setError("sharedWith", undefined);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const actual = form.kind === "actual";
    if (!v.validate(e.currentTarget, { sharedWith: actual && form.sharedWith.size === 0 ? "함께 쓴 사람을 1명 이상 골라 주세요." : undefined })) return;
    const ok = await run(() =>
      insertRow(supabase, "expenses", {
        trip_id: trip.id,
        title: form.title.trim(),
        category: form.category,
        amount: Number(form.amount),
        kind: form.kind,
        paid_by: actual ? form.paidBy : null,
        shared_with: actual ? [...form.sharedWith] : [],
      }),
    );
    if (ok) setForm({ ...empty(), kind: form.kind });
  };

  const addPanel = (
      <AddPanel id="add-budget" title="예산 · 지출 기록하기">
      <form noValidate onSubmit={handleSubmit} onChangeCapture={v.clearOnChange} className="space-y-4" aria-label="예산·지출 추가">
        <fieldset>
          <legend className={`mb-2 ${fieldLabel}`}>구분</legend>
          <div className="grid grid-cols-2 gap-2">
            {(Object.keys(KIND_LABEL) as Kind[]).map((k) => (
              <label key={k} className={choiceBox}>
                <input type="radio" name="kind" required checked={form.kind === k} onChange={() => set("kind", k)} />
                {KIND_LABEL[k]}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="space-y-1">
          <label className="flex flex-col gap-1.5">
            <span className={fieldLabel}>항목</span>
            <input {...v.field("title")} className={fieldInput} required maxLength={30} placeholder="예: KTX 왕복" value={form.title} onChange={(e) => set("title", e.target.value)} />
          </label>
          <FieldError id={v.errorId("title")} message={v.errors.title} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="flex flex-col gap-1.5">
              <span className={fieldLabel}>카테고리</span>
              <select {...v.field("category")} className={fieldInput} required value={form.category} onChange={(e) => set("category", e.target.value as BudgetCategory)}>
                <option value="" disabled>선택</option>
                {BUDGET_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{LABELS.budgetCategory[c]}</option>
                ))}
              </select>
            </label>
            <FieldError id={v.errorId("category")} message={v.errors.category} />
          </div>
          <div className="space-y-1">
            <label className="flex flex-col gap-1.5">
              <span className={fieldLabel}>금액 (원)</span>
              <input {...v.field("amount")} type="number" inputMode="numeric" className={fieldInput} required min={1} step={1} placeholder="0" value={form.amount} onChange={(e) => set("amount", e.target.value)} />
            </label>
            <FieldError id={v.errorId("amount")} message={v.errors.amount} />
          </div>
        </div>

        {form.kind === "actual" && (
          <>
            <div className="space-y-1">
              <label className="flex flex-col gap-1.5">
                <span className={fieldLabel}>결제한 사람</span>
                <select {...v.field("paidBy")} className={fieldInput} required value={form.paidBy} onChange={(e) => set("paidBy", e.target.value)}>
                  <option value="" disabled>선택</option>
                  {going.map((m) => (
                    <option key={m.user_id} value={m.user_id}>{m.display_name}</option>
                  ))}
                </select>
              </label>
              <FieldError id={v.errorId("paidBy")} message={v.errors.paidBy} />
            </div>
            <fieldset className="space-y-2">
              <legend className={`mb-2 ${fieldLabel}`}>함께 쓴 사람 ({form.sharedWith.size}명이 나눠 내요)</legend>
              <div className="grid grid-cols-2 gap-2">
                {going.map((m) => (
                  <label key={m.user_id} className={choiceBox}>
                    <input type="checkbox" name="sharedWith" checked={form.sharedWith.has(m.user_id)} onChange={() => toggleShare(m.user_id)} aria-describedby={v.errorId("sharedWith")} />
                    {m.display_name}
                  </label>
                ))}
              </div>
              <FieldError id={v.errorId("sharedWith")} message={v.errors.sharedWith} />
            </fieldset>
          </>
        )}
        <button type="submit" className={`w-full ${btnPrimary}`}>{KIND_LABEL[form.kind]} 추가</button>
      </form>
      </AddPanel>
  );

  const sorted = sortExpenses(expenses);
  const plans = sorted.filter((b) => b.kind === "plan");
  const actuals = sorted.filter((b) => b.kind === "actual");
  const per = (n: number) => wonKo(n / Math.max(going.length, 1));
  const limit = trip.budget_per_person;
  const sub = `1인 예상 ${wonKo(summary.planPerPerson)}${limit ? ` · 정한 1인 예산 ${wonKo(limit)} ${summary.planPerPerson <= limit ? "안이에요" : "을 넘었어요"}` : ""}`;
  return (
    <section className="space-y-6">
      <PageTitle title="예산" sub={sub} action={<AddButton label="항목 추가" onClick={() => openAdd("add-budget")} />} />
      <div className={tableCard}>
        <div className={tableHead}>
          <span className="min-w-0 flex-1">항목</span>
          <span className="w-[140px] lg:text-right">총액</span>
          <span className="w-[140px] lg:text-right">1인</span>
          <span className="hidden w-8 lg:block" />
        </div>
        {plans.length === 0 && <p className="border-t border-(--f-line) py-4 text-sm text-(--f-mute)">예산 항목이 없어요.</p>}
        {plans.map((b) => (
          <div key={b.id} className={tableRow}>
            <p className="min-w-0 flex-1"><span className="text-(--f-mute)">{LABELS.budgetCategory[b.category]} · </span>{b.title}</p>
            <span className="w-[140px] lg:text-right">{wonKo(b.amount)}</span>
            <span className="w-[140px] lg:text-right">{per(b.amount)}</span>
            <TrashButton label={`${b.title} 예산 삭제`} onClick={() => run(() => deleteRow(supabase, "expenses", b.id))} />
          </div>
        ))}
        <div className="flex flex-col gap-1 border-t border-(--f-line) py-3.5 text-sm font-medium lg:flex-row lg:items-start lg:gap-3">
          <p className="min-w-0 flex-1">합계</p>
          <p className="w-[140px] lg:text-right text-(--f-brand)">{wonKo(summary.plan)}</p>
          <p className="w-[140px] lg:text-right text-(--f-brand)">{wonKo(summary.planPerPerson)}</p>
          <span className="hidden w-8 lg:block" />
        </div>
      </div>

      {actuals.length > 0 && (
        <div className={tableCard}>
          <h3 className="flex h-11 items-center text-base font-bold">실제 지출</h3>
          <div className={tableHead}>
            <span className="min-w-0 flex-1">항목</span>
            <span className="w-[140px]">결제한 사람</span>
            <span className="w-[140px] lg:text-right">총액</span>
            <span className="hidden w-8 lg:block" />
          </div>
          {actuals.map((b) => (
            <div key={b.id} className={tableRow}>
              <p className="min-w-0 flex-1">
                <span className="text-(--f-mute)">{LABELS.budgetCategory[b.category]} · </span>{b.title}
                <span className="block text-xs text-(--f-mute)">{b.shared_with.length === going.length ? "전원" : b.shared_with.map(nameOf).join(", ")} 함께</span>
              </p>
              <span className="w-[140px] text-(--f-sub)">{nameOf(b.paid_by)}</span>
              <span className="w-[140px] lg:text-right">{wonKo(b.amount)}</span>
              <TrashButton label={`${b.title} 지출 삭제`} onClick={() => run(() => deleteRow(supabase, "expenses", b.id))} />
            </div>
          ))}
        </div>
      )}

      <div className={`${tableCard} space-y-3 !py-4`}>
        <h3 className="text-base font-bold">카테고리별 예산 대비 지출</h3>
        {summary.byCategory.map(({ category, plan, actual }) => {
          const over = actual > plan;
          const ratio = plan > 0 ? Math.min(actual / plan, 1) : actual > 0 ? 1 : 0;
          return (
            <div key={category} className="space-y-1">
              <div className="flex justify-between gap-2 text-sm">
                <span>{LABELS.budgetCategory[category]}</span>
                <span className={over ? "text-(--f-err)" : "text-(--f-sub)"}>{won(actual)} / {won(plan)}</span>
              </div>
              <div className="h-1.5 rounded-full bg-(--f-gray)" aria-hidden>
                <div className={`h-full rounded-full ${over ? "bg-(--f-err)" : "bg-(--f-brand)"}`} style={{ width: `${ratio * 100}%` }} />
              </div>
            </div>
          );
        })}
      </div>
      {addPanel}
    </section>
  );
}
