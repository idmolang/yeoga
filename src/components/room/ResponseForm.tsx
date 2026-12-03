"use client";

// F-05 조율 응답: 날짜(출발 시간 포함) → 여행지(미정일 때) → 예산 → 스타일
// 이름은 참여할 때 이미 받았으므로 FRD 7장의 1단계(이름)는 건너뛴다. 마감 전까지 다시 열어 고칠 수 있다.

import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { DotLoader } from "@/components/ai/AiBadge";
import BottomCTA from "@/components/BottomCTA";
import EmptyState from "@/components/EmptyState";
import FieldError from "@/components/FieldError";
import Intro from "@/components/Intro";
import DateCalendar from "@/components/room/DateCalendar";
import { useRoomContext } from "@/components/room/RoomContext";
import StepProgress from "@/components/StepProgress";
import { choice, chip, fieldLabel, ghostButton, input, muted, pageDesc, pageTitle, primaryButtonXl, row, rowGroup, secondaryButton, subtleBox } from "@/components/styles";
import { dateRange, formatKDate, weekday } from "@/lib/date";
import { saveResponse } from "@/lib/db";
import { responsesOpen } from "@/lib/stage";
import { useValidation } from "@/lib/validation";
import type { DepartSlot } from "@/types/db";
import { LABELS, type Style } from "@/types/trip";

const BUDGET_PRESETS = [
  { label: "20만 원 이하", value: 150000, match: (n: number) => n > 0 && n <= 200000 },
  { label: "20~30만 원", value: 250000, match: (n: number) => n > 200000 && n <= 300000 },
  { label: "30~50만 원", value: 400000, match: (n: number) => n > 300000 && n <= 500000 },
  { label: "50만 원 이상", value: 600000, match: (n: number) => n > 500000 },
];

export const DEPART_LABEL: Record<DepartSlot, string> = {
  morning: "오전 (12시 전)",
  afternoon: "오후 (12~18시)",
  evening: "저녁 (18시 이후)",
  any: "상관없음",
};

type StepId = "dates" | "budget" | "styles" | "places" | "depart";
// 단계마다 한 줄 설명 (dates·places 는 화면 안의 기존 안내 문구를 그대로 쓴다)
const STEP_DESC: Partial<Record<StepId, string>> = {
  styles: "여러 개 골라도 돼요.",
  depart: "가장 편한 시간대를 하나 골라 주세요.",
};
const STEP_TITLE: Record<StepId, string> = {
  dates: "언제 갈 수 있어요?",
  budget: "1인 예산은 얼마까지 괜찮아요?",
  styles: "어떤 여행이 좋아요?",
  places: "어디가 좋아요?",
  depart: "출발은 언제가 편해요?",
};

export default function ResponseForm({ onDone }: { onDone: () => void }) {
  const { data, me, supabase, run } = useRoomContext();
  const { trip, options, votes } = data;
  const mine = data.responses.find((r) => r.user_id === me);
  const open = responsesOpen(trip);
  const [editing, setEditing] = useState(!mine);
  const [done, setDone] = useState(false);

  if (done) {
    const total = data.members.length;
    return (
      <section className="flex min-h-[55svh] flex-col items-center justify-center gap-3 text-center">
        <span className="flex size-16 items-center justify-center rounded-full bg-brand-50 text-brand-500" aria-hidden>
          <svg viewBox="0 0 24 24" className="size-8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
        </span>
        <h2 className="text-2xl font-bold tracking-[-0.02em]">응답을 보냈어요</h2>
        <p className="text-[15px] leading-[1.55] text-text-secondary">
          친구들이 다 응답하면 방장이 날짜를 확정해요.
          <br />
          지금 {data.responses.length}/{total}명이 응답했어요.
        </p>
        <BottomCTA>
          <button type="button" className={`${primaryButtonXl} w-full`} onClick={() => { setDone(false); onDone(); }}>조율 현황 보기</button>
        </BottomCTA>
      </section>
    );
  }
  if (!open || (mine && !editing)) {
    return <ResponseSummary open={open} onEdit={() => setEditing(true)} />;
  }
  return (
    <ResponseSteps
      key={mine?.updated_at ?? "new"}
      initial={{
        dates: new Set(mine?.available_dates ?? []),
        budget: mine?.budget ?? 300000,
        styles: mine?.styles ?? [],
        voteIds: votes.filter((v) => v.user_id === me).map((v) => v.option_id),
        depart: mine?.depart_slot ?? "any",
      }}
      onSubmit={async (values) => {
        const ok = await run(() =>
          saveResponse(supabase, data, me, {
            availableDates: [...values.dates],
            budget: values.budget,
            styles: values.styles,
            departSlot: values.depart,
            voteIds: values.voteIds,
            proposals: values.proposals,
          }),
        );
        if (ok) {
          setEditing(false);
          setDone(true);
        }
        return ok;
      }}
      showPlaces={!trip.destination_fixed}
      options={options}
      windowDates={dateRange(trip.window_start, trip.window_end)}
    />
  );
}

interface Values {
  dates: Set<string>;
  budget: number;
  styles: Style[];
  voteIds: string[];
  depart: DepartSlot;
}

function ResponseSteps({
  initial,
  onSubmit,
  showPlaces,
  options,
  windowDates,
}: {
  initial: Values;
  onSubmit: (v: Values & { proposals: string[] }) => Promise<boolean>;
  showPlaces: boolean;
  options: { id: string; name: string }[];
  windowDates: string[];
}) {
  const v = useValidation("response");
  const deadlineNote = `${formatKDate(useRoomContext().data.trip.response_deadline)}까지 응답해 주세요`;
  const steps: StepId[] = ["dates", ...(showPlaces ? (["places"] as StepId[]) : []), "budget", "styles"];
  const [step, setStep] = useState(0);
  const [values, setValues] = useState<Values>(initial);
  const [proposals, setProposals] = useState<string[]>([]);
  const [proposal, setProposal] = useState("");
  const [pending, setPending] = useState(false);
  const [sendFailed, setSendFailed] = useState(false);
  const fieldsetRef = useRef<HTMLFieldSetElement>(null);
  const current = steps[step];
  const isLast = step === steps.length - 1;

  useEffect(() => {
    fieldsetRef.current?.querySelector<HTMLElement>("input, select, textarea")?.focus({ preventScroll: true });
  }, [step]);

  const set = <K extends keyof Values>(key: K, value: Values[K]) => setValues((p) => ({ ...p, [key]: value }));
  const toggleDate = (date: string) => {
    const next = new Set(values.dates);
    if (next.has(date)) next.delete(date);
    else next.add(date);
    set("dates", next);
    v.setError("dates", undefined);
  };
  const toggleStyle = (s: Style) => {
    set("styles", values.styles.includes(s) ? values.styles.filter((x) => x !== s) : [...values.styles, s]);
    v.setError("styles", undefined);
  };
  const toggleVote = (id: string) =>
    set("voteIds", values.voteIds.includes(id) ? values.voteIds.filter((x) => x !== id) : [...values.voteIds, id]);

  const addProposal = () => {
    const name = proposal.trim();
    if (!name) return v.setError("proposal", "제안할 여행지를 입력해 주세요.");
    const existing = options.find((o) => o.name === name);
    if (existing) {
      if (!values.voteIds.includes(existing.id)) toggleVote(existing.id);
      setProposal("");
      return v.setError("proposal", `"${name}"은(는) 이미 후보에 있어서 투표에 체크했어요.`);
    }
    if (proposals.includes(name)) return v.setError("proposal", "이미 제안한 여행지예요.");
    setProposals([...proposals, name]);
    setProposal("");
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    // 체크박스 묶음 "1개 이상"은 HTML 속성으로 못 하므로 스크립트로 검사
    const extra =
      current === "dates" && values.dates.size === 0
        ? { dates: "가능한 날짜를 하루 이상 골라 주세요." }
        : current === "styles" && values.styles.length === 0
          ? { styles: "여행 스타일을 하나 이상 골라 주세요." }
          : {};
    if (!v.validate(fieldsetRef.current, extra)) return;
    if (!isLast) return setStep(step + 1);
    setPending(true);
    setSendFailed(false);
    const ok = await onSubmit({ ...values, proposals });
    if (!ok) setSendFailed(true);
    setPending(false);
  };

  const weekends = windowDates.filter((d) => [0, 5, 6].includes(weekday(d)));

  if (pending && isLast) {
    return (
      <section className="flex min-h-[55svh] flex-col items-center justify-center gap-4 text-center">
        <DotLoader />
        <p className="text-[15px] text-text-secondary">응답을 보내는 중이에요</p>
        <BottomCTA>
          <button type="button" disabled className={`${primaryButtonXl} w-full`}>보내는 중…</button>
        </BottomCTA>
      </section>
    );
  }

  return (
    <form noValidate onSubmit={handleSubmit} onChangeCapture={v.clearOnChange} className="space-y-8">
      <div className="space-y-2">
        <div className="flex h-10 items-center">
          {step > 0 && (
            <button type="button" onClick={() => setStep(step - 1)} className={`${ghostButton} -ml-3 gap-1 pl-2`}>
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="m15 5-7 7 7 7" />
              </svg>
              이전
            </button>
          )}
        </div>
        <StepProgress step={step} total={steps.length} />
      </div>

      <fieldset key={current} ref={fieldsetRef} className="form-step-shell intro min-w-0 space-y-6" style={{ "--intro-dur": "240ms", "--intro-dist": "8px" } as CSSProperties}>
        <legend className="sr-only">{STEP_TITLE[current]}</legend><h2 className={pageTitle}>{STEP_TITLE[current]}</h2>
        <p className={pageDesc}>
          {current === "dates"
            ? "가능한 날을 모두 눌러 주세요."
            : current === "places"
              ? "가고 싶은 곳에 모두 투표하세요 (선택). 없으면 직접 제안할 수 있어요."
              : current === "budget"
                ? "교통·숙소·식비를 포함한 희망 금액이에요."
                : STEP_DESC[current]}
        </p>

        {current === "dates" && (
          <>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={secondaryButton} onClick={() => set("dates", new Set(windowDates))}>전체 선택</button>
              <button type="button" className={secondaryButton} onClick={() => set("dates", new Set([...values.dates, ...weekends]))}>금·토·일 추가</button>
              <button type="button" className={ghostButton} onClick={() => set("dates", new Set())}>모두 해제</button>
            </div>
            <DateCalendar mode="select" name="dates" dates={windowDates} selected={values.dates} onToggle={toggleDate} describedBy={v.errorId("dates")} />
            <FieldError id={v.errorId("dates")} message={v.errors.dates} />
            {values.dates.size > 0 && <p className="text-sm font-semibold text-brand-text">{values.dates.size}일 골랐어요</p>}
            <details className="room-options"><summary>출발 시간대 · {DEPART_LABEL[values.depart]}</summary>          <div className="space-y-3">
            {(Object.keys(DEPART_LABEL) as DepartSlot[]).map((s) => (
              <label key={s} className={`${choice}`}>
                <input type="radio" name="depart" checked={values.depart === s} onChange={() => set("depart", s)} />
                {DEPART_LABEL[s]}
              </label>
            ))}
          </div>
</details>
          </>
        )}

        {current === "budget" && (
          <div className="space-y-3">
            {BUDGET_PRESETS.map((o) => (
              <label key={o.label} className={choice}>
                <input type="radio" name="budget-preset" checked={o.match(values.budget)} onChange={() => set("budget", o.value)} />
                {o.label}
              </label>
            ))}
            <label className="block space-y-2 pt-2">
              <span className={fieldLabel}>직접 입력 (원, 교통·숙소·식비 포함)</span>
              <input
                {...v.field("budget")}
                type="number"
                inputMode="numeric"
                className={input}
                required
                min={50000}
                max={5000000}
                step={10000}
                value={values.budget || ""}
                onChange={(e) => set("budget", Number(e.target.value))}
              />
            </label>
            <FieldError id={v.errorId("budget")} message={v.errors.budget} />
            <p className="flex items-center gap-2 text-sm text-text-secondary">
              <svg viewBox="0 0 24 24" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><circle cx="12" cy="8" r="4" /><path d="M4 20c0-4 4-6 8-6s8 2 8 6" /></svg>
              누가 얼마를 골랐는지는 친구들에게 보이지 않아요
            </p>
          </div>
        )}

        {current === "styles" && (
          <>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(LABELS.style) as Style[]).map((s) => (
                <label key={s} className={chip}>
                  <input type="checkbox" name="styles" className="sr-only" checked={values.styles.includes(s)} onChange={() => toggleStyle(s)} aria-describedby={v.errorId("styles")} />
                  {LABELS.style[s]}
                </label>
              ))}
            </div>
            {values.styles.length > 0 && <p className="text-sm font-semibold text-brand-text">{values.styles.length}개 골랐어요</p>}
            <FieldError id={v.errorId("styles")} message={v.errors.styles} />
          </>
        )}

        {current === "places" && (
          <>
            {options.length + proposals.length === 0 && <p className={subtleBox}>아직 후보가 없어요. 첫 후보를 제안해 주세요!</p>}
            <div className="space-y-3">
              {options.map((o) => (
                <label key={o.id} className={`${choice}`}>
                  <input type="checkbox" name="votes" checked={values.voteIds.includes(o.id)} onChange={() => toggleVote(o.id)} />
                  {o.name}
                </label>
              ))}
              {proposals.map((name) => (
                <label key={name} className={`${choice}`}>
                  <input type="checkbox" name="proposals" checked onChange={() => setProposals(proposals.filter((p) => p !== name))} />
                  {name} <span className="text-xs text-brand-text">내 제안</span>
                </label>
              ))}
            </div>
            <div className="space-y-2">
              <div className="flex items-end gap-2">
                <label className="block min-w-0 flex-1 space-y-2">
                  <span className={fieldLabel}>여행지 제안</span>
                  <input
                    {...v.field("proposal")}
                    className={input}
                    maxLength={30}
                    placeholder="예: 여수"
                    value={proposal}
                    onChange={(e) => setProposal(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault(); // Enter 는 "다음"이 아니라 제안 추가
                        addProposal();
                      }
                    }}
                  />
                </label>
                <button type="button" className={`${secondaryButton} min-h-12`} onClick={addProposal}>추가</button>
              </div>
              <FieldError id={v.errorId("proposal")} message={v.errors.proposal} />
            </div>
          </>
        )}

      </fieldset>

      {sendFailed && (
        <p role="alert" className="flex gap-2 rounded-2xl border border-(--error) bg-surface p-4 text-[15px] leading-[1.55] text-(--error)">
          <span aria-hidden>⚠</span>응답을 보내지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.
        </p>
      )}

      <BottomCTA note={current === "places" ? `${values.voteIds.length + proposals.length}곳 골랐어요` : deadlineNote}>
        <button type="submit" disabled={pending} className={`${primaryButtonXl} w-full`}>
          {isLast ? (sendFailed ? "다시 보내기" : "응답 완료하기") : "다음"}
        </button>
      </BottomCTA>
    </form>
  );
}

/** 내 응답 요약 (마감 후, 또는 저장 후) */
function ResponseSummary({ open, onEdit }: { open: boolean; onEdit: () => void }) {
  const { data, me } = useRoomContext();
  const mine = data.responses.find((r) => r.user_id === me);
  const myVotes = data.votes.filter((v) => v.user_id === me).map((v) => data.options.find((o) => o.id === v.option_id)?.name).filter(Boolean);

  return (
    <section aria-labelledby="my-response" className="space-y-6">
      <Intro as="header" size="md" className="space-y-2">
        <h2 id="my-response" className={pageTitle}>내 응답</h2>
        {!open && <p className={pageDesc}>{data.trip.status === "collecting" ? "응답 마감일이 지나서" : "방장이 응답을 마감해서"} 더 이상 고칠 수 없어요.</p>}
      </Intro>
      {mine ? (
        <dl className={rowGroup}>
          <div className={row}><dt className={muted}>가능한 날짜</dt><dd className="text-right">{mine.available_dates.length}일 · {mine.available_dates.slice(0, 3).map(formatKDate).join(", ")}{mine.available_dates.length > 3 ? " …" : ""}</dd></div>
          <div className={row}><dt className={muted}>희망 1인 예산</dt><dd className="text-right">{mine.budget.toLocaleString("ko-KR")}원</dd></div>
          <div className={row}><dt className={muted}>스타일</dt><dd className="text-right">{mine.styles.map((s) => LABELS.style[s]).join(", ")}</dd></div>
          <div className={row}><dt className={muted}>출발 시간대</dt><dd className="text-right">{DEPART_LABEL[mine.depart_slot]}</dd></div>
          {!data.trip.destination_fixed && <div className={row}><dt className={muted}>투표한 여행지</dt><dd className="text-right">{myVotes.join(", ") || "없음"}</dd></div>}
        </dl>
      ) : (
        <EmptyState title="응답하지 않았어요" />
      )}
      {open && (
        <BottomCTA>
          <button type="button" className={`${primaryButtonXl} w-full`} onClick={onEdit}>
            {mine ? "응답 고치기" : "응답하기"}
          </button>
        </BottomCTA>
      )}
    </section>
  );
}
