"use client";

// F-08 확정 (방장만): 날짜·출발/귀가 시간·여행지·1인 예산·참여 인원. 기본값은 조율 추천값.
// 확정하면 generate.ts 로 계획 뼈대를 만들어 confirm_trip() 한 번으로 저장하고 준비 단계로 넘어간다.

import { useState, type FormEvent } from "react";
import FieldError from "@/components/FieldError";
import { useRoomContext } from "@/components/room/RoomContext";
import { cardBox, cardHead, CheckBox } from "@/components/room/desk/ui";
import { btnPrimaryL, fieldHint, fieldInput, fieldLabel } from "@/components/shell/ui";
import { budgetTooHigh, type Coordination } from "@/lib/coordinate";
import { addDays, diffDays, todayISO } from "@/lib/date";
import { confirmTrip } from "@/lib/db";
import { generatePlan } from "@/lib/generate";
import { useValidation } from "@/lib/validation";
import { LABELS } from "@/types/trip";

export default function ConfirmForm({ c }: { c: Coordination }) {
  const { data, supabase, run } = useRoomContext();
  const { trip } = data;
  const v = useValidation("confirm");
  const [pending, setPending] = useState(false);
  const [form, setForm] = useState({
    startDate: c.suggested.startDate < todayISO() ? todayISO() : c.suggested.startDate,
    endDate: c.suggested.endDate < todayISO() ? todayISO() : c.suggested.endDate,
    departTime: "",
    returnTime: "",
    destination: c.suggested.destination,
    budget: c.suggested.budget,
    going: new Set(c.suggested.going),
  });
  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => setForm((p) => ({ ...p, [key]: value }));
  const toggleGoing = (id: string) => {
    const next = new Set(form.going);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    set("going", next);
    v.setError("going", undefined);
  };

  const dayTrip = form.startDate !== "" && form.startDate === form.endDate;
  const warn = budgetTooHigh(form.budget, c.budget.min);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const extra = {
      going: form.going.size === 0 ? "참여 인원을 1명 이상 골라 주세요." : undefined,
      returnTime:
        dayTrip && form.departTime && form.returnTime && form.returnTime <= form.departTime
          ? "당일치기는 귀가 시간이 출발 시간보다 늦어야 해요."
          : undefined,
    };
    if (!v.validate(e.currentTarget, extra)) return;
    if (!confirm(`${form.destination.trim()} · ${form.startDate} ~ ${form.endDate}로 확정할까요?\n확정하면 응답을 더 받지 않고 계획이 만들어져요.`)) return;

    const going = [...form.going];
    const plan = generatePlan({
      region: trip.region,
      startDate: form.startDate,
      endDate: form.endDate,
      departTime: form.departTime,
      returnTime: form.returnTime,
      budgetPerPerson: form.budget,
      people: going.length,
      styles: c.suggested.styles,
    });
    setPending(true);
    await run(() =>
      confirmTrip(supabase, trip.id, {
        start_date: form.startDate,
        end_date: form.endDate,
        depart_time: form.departTime,
        return_time: form.returnTime,
        destination: form.destination.trim(),
        budget_per_person: form.budget,
        styles: c.suggested.styles,
        going,
        todos: plan.todos,
        slots: plan.slots,
        budget: plan.budget,
        // 공용 준비물은 한 개, 개인 준비물은 참여자마다 하나씩
        packing: plan.packing.flatMap((p): (typeof p & { owner_id: string | null })[] =>
          p.shared ? [{ ...p, owner_id: null }] : going.map((owner_id) => ({ ...p, owner_id })),
        ),
      }),
    );
    setPending(false);
  };

  return (
    <form noValidate onSubmit={handleSubmit} onChangeCapture={v.clearOnChange} className="space-y-6" aria-label="확정하기">
      <section className={`${cardBox} space-y-3`} aria-label="이대로 확정할까요?">
      {cardHead("이대로 확정할까요?", "친구들 응답을 모은 추천값이에요")}
      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[
          ["기간", form.startDate && form.endDate ? `${form.startDate} ~ ${form.endDate}` : "-"],
          ["여행지", form.destination || "-"],
          ["1인 예산", form.budget ? `${form.budget.toLocaleString("ko-KR")}원` : "-"],
        ].map(([k, val]) => (
          <div key={k} className="min-w-0 rounded-xl bg-(--f-bg) px-4 py-3">
            <dt className="text-xs text-(--f-sub)">{k}</dt>
            <dd className="mt-1 truncate text-[17px] font-bold text-(--f-text)">{val}</dd>
          </div>
        ))}
      </dl>
      </section>

      <section className={`${cardBox} space-y-4`} aria-label="확정 내용 바꾸기">
      {cardHead("바꿀 게 있으면 고쳐 주세요")}
      <div className="grid grid-cols-1 gap-3 min-[400px]:grid-cols-2">
        <div className="space-y-1">
          <label className="flex flex-col gap-1.5">
            <span className={fieldLabel}>출발일</span>
            <input {...v.field("startDate")} type="date" className={fieldInput} required min={todayISO()} value={form.startDate} onChange={(e) => set("startDate", e.target.value)} />
          </label>
          <FieldError id={v.errorId("startDate")} message={v.errors.startDate} />
        </div>
        <div className="space-y-1">
          <label className="flex flex-col gap-1.5">
            <span className={fieldLabel}>도착일</span>
            <input
              {...v.field("endDate")}
              type="date"
              className={fieldInput}
              required
              min={form.startDate || todayISO()}
              max={form.startDate ? addDays(form.startDate, 30) : undefined}
              value={form.endDate}
              onChange={(e) => set("endDate", e.target.value)}
            />
          </label>
          <FieldError id={v.errorId("endDate")} message={v.errors.endDate} />
        </div>
        <div className="space-y-1">
          <label className="flex flex-col gap-1.5">
            <span className={fieldLabel}>출발 시간 (선택)</span>
            <input {...v.field("departTime")} type="time" className={fieldInput} value={form.departTime} onChange={(e) => set("departTime", e.target.value)} />
          </label>
          <FieldError id={v.errorId("departTime")} message={v.errors.departTime} />
        </div>
        <div className="space-y-1">
          <label className="flex flex-col gap-1.5">
            <span className={fieldLabel}>귀가 시간 (선택)</span>
            <input {...v.field("returnTime")} type="time" className={fieldInput} value={form.returnTime} onChange={(e) => set("returnTime", e.target.value)} />
          </label>
          <FieldError id={v.errorId("returnTime")} message={v.errors.returnTime} />
        </div>
      </div>
      {form.startDate && form.endDate && form.endDate >= form.startDate && (
        <p className={fieldHint}>{dayTrip ? "당일치기" : `${diffDays(form.startDate, form.endDate)}박 ${diffDays(form.startDate, form.endDate) + 1}일`} · 시간을 비우면 첫날 오전 출발, 마지막 날 저녁 귀가로 잡아요.</p>
      )}

      <div className="space-y-1">
        <label className="flex flex-col gap-1.5">
          <span className={fieldLabel}>여행지</span>
          <input {...v.field("destination")} className={fieldInput} required maxLength={30} list="destination-options" value={form.destination} onChange={(e) => set("destination", e.target.value)} />
        </label>
        <datalist id="destination-options">
          {c.destinations.map((d) => (
            <option key={d.option.id} value={d.option.name} />
          ))}
        </datalist>
        <FieldError id={v.errorId("destination")} message={v.errors.destination} />
      </div>

      <div className="space-y-1">
        <label className="flex flex-col gap-1.5">
          <span className={fieldLabel}>1인 예산 (원)</span>
          <input
            {...v.field("budget")}
            type="number"
            inputMode="numeric"
            className={fieldInput}
            required
            min={50000}
            step={10000}
            value={form.budget || ""}
            onChange={(e) => set("budget", Number(e.target.value))}
          />
        </label>
        <FieldError id={v.errorId("budget")} message={v.errors.budget} />
        {warn && (
          <p role="status" className="text-xs text-(--f-err)">
            예산이 부담스러운 참여자가 있어요. (가장 낮은 희망 예산 {c.budget.min.toLocaleString("ko-KR")}원보다 30% 이상 높아요)
          </p>
        )}
      </div>

      <fieldset className="space-y-2">
        <legend className={`mb-2 ${fieldLabel}`}>참여 인원 ({form.going.size}명)</legend>
        <div className="grid grid-cols-2 gap-2">
          {data.members.map((m) => (
            <div key={m.user_id} className={`flex items-center gap-3 rounded-xl border px-4 py-3 ${form.going.has(m.user_id) ? "border-(--f-brand) bg-(--f-brand-50)" : "border-(--f-line) bg-(--f-card)"}`}>
              <CheckBox checked={form.going.has(m.user_id)} onChange={() => toggleGoing(m.user_id)} label={`${m.display_name} 참여`} />
              <span className="min-w-0 text-sm font-medium text-(--f-text)">
                {m.display_name}
                {!c.responders.includes(m.user_id) && <span className="block text-xs font-normal text-(--f-mute)">응답 안 함</span>}
              </span>
            </div>
          ))}
        </div>
        <FieldError id={v.errorId("going")} message={v.errors.going} />
      </fieldset>

      <p className={fieldHint}>계획에 반영할 스타일: {c.suggested.styles.map((s) => LABELS.style[s]).join(", ")}</p>
      </section>

      <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center sm:justify-end sm:gap-4">
        <p className="text-center text-xs text-(--f-mute)">확정하면 응답을 더 받지 않아요</p>
        <button type="submit" disabled={pending} className={`${btnPrimaryL} sm:w-48`}>
          {pending ? "계획 만드는 중…" : "확정하기"}
        </button>
      </div>
    </form>
  );
}
