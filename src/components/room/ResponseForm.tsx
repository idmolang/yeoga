"use client";

// F-05 조율 응답 (Figma 참여자 / 설문 · 완료): 날짜 → 예산 → 스타일 → 여행지(미정일 때) → 출발 시간대
// 이름은 참여할 때 이미 받았으므로 이름 단계는 없다. 마감 전까지 다시 열어 고칠 수 있다.
// 화면은 상단 바 + 가운데 열(560px, 360px 폰에서는 좌우 20px 여백)만 있는 전체 화면이다.

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { DotLoader } from "@/components/ai/AiBadge";
import BottomCTA from "@/components/BottomCTA";
import EmptyState from "@/components/EmptyState";
import FieldError from "@/components/FieldError";
import Intro from "@/components/Intro";
import Icon from "@/components/room/desk/Icons";
import { useRoomContext } from "@/components/room/RoomContext";
import { muted, pageDesc, pageTitle, primaryButtonXl, row, rowGroup } from "@/components/styles";
import { dateRange, formatKDate, weekday } from "@/lib/date";
import { dayColor, useHolidays } from "@/lib/useHolidays";
import { addOption, saveResponse } from "@/lib/db";
import { responsesOpen } from "@/lib/stage";
import { useValidation } from "@/lib/validation";
import type { DepartSlot } from "@/types/db";
import { LABELS, type Style } from "@/types/trip";

/** 예산 구간 버튼 (선택하면 value 가 DB budget 으로 저장된다) */
export const BUDGET_CHOICES = [
  { label: "10만 원 이하", value: 100000 },
  { label: "10~20만 원", value: 150000 },
  { label: "20~30만 원", value: 250000 },
  { label: "30~50만 원", value: 400000 },
  { label: "50~100만 원", value: 750000 },
  { label: "100만 원 이상", value: 1000000 },
] as const;

/** 저장된 예산이 어느 구간인지 (-1: 아직 고르지 않음). 예전에 직접 입력한 금액도 가까운 구간으로 보여 준다 */
export const budgetIndex = (n: number) =>
  n <= 0 ? -1 : n <= 100000 ? 0 : n <= 200000 ? 1 : n <= 300000 ? 2 : n <= 500000 ? 3 : n < 1000000 ? 4 : 5;

export const DEPART_LABEL: Record<DepartSlot, string> = {
  morning: "오전 (12시 전)",
  afternoon: "오후 (12~18시)",
  evening: "저녁 (18시 이후)",
  any: "상관없음",
};

/** 설문 5단계의 출발 시간대 문구 */
const DEPART_CHOICE: Record<DepartSlot, string> = {
  morning: "오전 (6시 ~ 12시)",
  afternoon: "오후 (12시 ~ 18시)",
  evening: "저녁 (18시 이후)",
  any: "상관없음",
};

type StepId = "dates" | "budget" | "styles" | "places" | "depart";
const STEP_TITLE: Record<StepId, string> = {
  dates: "언제 갈 수 있어요?",
  budget: "1인 예산은 얼마까지 괜찮아요?",
  styles: "어떤 여행이 좋아요?",
  places: "어디로 가고 싶어요?",
  depart: "언제 출발하면 좋아요?",
};

// ───────── 화면 틀 ─────────

/** 전체 화면 틀: 상단 바(로고·여행 이름) + 스크롤되는 본문. .desk 가 Figma 색·글꼴을 준다 */
function SurveyShell({ children, wide }: { children: ReactNode; wide?: boolean }) {
  const { data } = useRoomContext();
  return (
    <div className="desk fixed inset-0 z-[60] overflow-y-auto bg-(--f-bg) text-(--f-text)">
      <div className="flex h-14 items-center gap-2.5 border-b border-(--f-line) bg-(--f-card) px-5 sm:h-16 sm:px-8">
        <Link href="/" className="flex items-center gap-2.5" aria-label="여가 첫 화면으로">
          <span className="flex size-7 items-center justify-center rounded-lg bg-(--f-brand) text-white"><Icon name="plane" size={16} /></span>
          <span className="text-base font-bold">여가</span>
        </Link>
        <span className="min-w-0 flex-1" />
        <span className="min-w-0 truncate text-sm font-medium text-(--f-sub)">{data.trip.name}</span>
      </div>
      <div className={`mx-auto w-full px-5 pb-8 pt-8 sm:px-0 sm:pt-12 ${wide ? "max-w-[480px]" : "max-w-[560px]"}`}>{children}</div>
    </div>
  );
}

const primaryBtn =
  "flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-(--f-brand) px-5 text-[15px] font-bold text-white transition hover:brightness-110 active:brightness-90 disabled:cursor-not-allowed disabled:opacity-30";

function ProgressBar({ step, total }: { step: number; total: number }) {
  return (
    <div role="progressbar" aria-valuemin={1} aria-valuemax={total} aria-valuenow={step + 1} aria-label="설문 진행" className="flex h-1.5 gap-1.5">
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={`h-full flex-1 rounded-[3px] ${i <= step ? "bg-(--f-brand)" : "bg-(--f-line)"}`} />
      ))}
    </div>
  );
}

// ───────── 입력 조각 ─────────

/** 하나만 고르는 구간 버튼 (높이 56) */
function ChoiceRow({ label, checked, onChange, name }: { label: string; checked: boolean; onChange: () => void; name: string }) {
  return (
    <label
      className={`flex h-14 cursor-pointer items-center gap-3 rounded-xl px-5 text-sm font-medium transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-(--f-brand) ${
        checked ? "border-[1.5px] border-(--f-brand) bg-(--f-brand-50) text-(--f-brand)" : "border border-(--f-line) bg-(--f-card) text-(--f-text)"
      }`}
    >
      <input type="radio" name={name} className="sr-only" checked={checked} onChange={onChange} />
      <span className="min-w-0 flex-1">{label}</span>
      <span className={`flex size-[22px] shrink-0 items-center justify-center rounded-full ${checked ? "bg-(--f-brand) text-white" : "border-[1.5px] border-(--f-line)"}`} aria-hidden>
        {checked && <Icon name="check" size={14} />}
      </span>
    </label>
  );
}

/** 여러 개 고르는 알약 (높이 48) */
function ChipToggle({ label, checked, onChange, name }: { label: string; checked: boolean; onChange: () => void; name: string }) {
  return (
    <label
      className={`flex h-12 cursor-pointer items-center justify-center gap-1.5 rounded-full px-[18px] text-sm font-medium transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-(--f-brand) ${
        checked ? "border-[1.5px] border-(--f-brand) bg-(--f-brand-50) text-(--f-brand)" : "border border-(--f-line) bg-(--f-card) text-(--f-text)"
      }`}
    >
      <input type="checkbox" name={name} className="sr-only" checked={checked} onChange={onChange} />
      {checked && <Icon name="check" size={16} />}
      <span className="whitespace-nowrap">{label}</span>
    </label>
  );
}

const WEEK = ["일", "월", "화", "수", "목", "금", "토"];

/** 가능한 날짜 달력: 날짜마다 체크박스(키보드로 선택), 고른 날은 파란 원 */
function SurveyCalendar({ dates, selected, onToggle, describedBy }: { dates: string[]; selected: Set<string>; onToggle: (d: string) => void; describedBy?: string }) {
  const months = new Map<string, string[]>();
  for (const d of dates) months.set(d.slice(0, 7), [...(months.get(d.slice(0, 7)) ?? []), d]);
  const holidays = useHolidays(dates);
  return (
    <div className="space-y-5 rounded-2xl border border-(--f-line) bg-(--f-card) px-3 py-4 sm:px-5 sm:py-5">
      {[...months.entries()].map(([month, days]) => (
        <div key={month} className="space-y-1">
          <p className="pb-1 text-center text-base font-bold">{month.slice(0, 4)}년 {Number(month.slice(5))}월</p>
          <div className="grid grid-cols-7 text-center text-xs text-(--f-mute)" aria-hidden>
            {WEEK.map((w, i) => <span key={w} className={`py-1 ${i === 0 ? "text-red-500" : i === 6 ? "text-blue-500" : ""}`}>{w}</span>)}
          </div>
          <ul className="grid grid-cols-7">
            {Array.from({ length: weekday(days[0]) }, (_, i) => <li key={`b${i}`} aria-hidden />)}
            {days.map((date) => {
              const n = Number(date.slice(8));
              const hName = holidays[date];
              const color = dayColor(weekday(date), !!hName);
              return (
                <li key={date} className="flex h-14 items-center justify-center">
                  <label className="relative flex size-11 cursor-pointer items-center justify-center" title={hName}>
                    <input
                      type="checkbox"
                      name="dates"
                      className="peer sr-only"
                      checked={selected.has(date)}
                      onChange={() => onToggle(date)}
                      aria-label={hName ? `${formatKDate(date)} ${hName}, 공휴일` : formatKDate(date)}
                      aria-describedby={describedBy}
                    />
                    <span className="absolute inset-0 rounded-full transition-colors peer-checked:bg-(--f-brand) peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-(--f-brand)" aria-hidden />
                    <span className={`relative text-sm font-medium peer-checked:text-white ${color}`} aria-hidden>{n}</span>
                    {hName && (
                      <>
                        <span className="absolute bottom-0.5 left-1/2 size-1 -translate-x-1/2 rounded-full bg-red-500 sm:hidden" aria-hidden />
                        <span className="absolute -bottom-2.5 left-1/2 hidden max-w-14 -translate-x-1/2 truncate text-[10px] leading-none text-red-500 sm:block" aria-hidden>{hName}</span>
                      </>
                    )}
                  </label>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

const quick =
  "flex h-12 flex-1 items-center justify-center gap-2 rounded-xl border border-(--f-line) bg-(--f-card) px-2 text-sm font-bold text-(--f-text) transition-colors hover:bg-(--f-gray) sm:flex-none sm:px-4 sm:text-[15px]";

// ───────── 응답 화면 ─────────

export default function ResponseForm({ onDone }: { onDone: () => void }) {
  const { data, me, supabase, run } = useRoomContext();
  const { trip, options, votes } = data;
  const mine = data.responses.find((r) => r.user_id === me);
  const open = responsesOpen(trip);
  const [editing, setEditing] = useState(!mine);

  if (!open) return <ResponseSummary open={false} onEdit={() => setEditing(true)} />;
  if (mine && !editing) return <DoneScreen onEdit={() => setEditing(true)} onDone={onDone} />;
  return (
    <ResponseSteps
      key={mine?.updated_at ?? "new"}
      initial={{
        dates: new Set(mine?.available_dates ?? []),
        budget: mine?.budget ?? 0,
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
            proposals: [],
          }),
        );
        if (ok) setEditing(false);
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
  onSubmit: (v: Values) => Promise<boolean>;
  showPlaces: boolean;
  options: { id: string; name: string }[];
  windowDates: string[];
}) {
  const v = useValidation("response");
  const steps: StepId[] = ["dates", "budget", "styles", ...(showPlaces ? (["places"] as StepId[]) : []), "depart"];
  const [step, setStep] = useState(0);
  const [values, setValues] = useState<Values>(initial);
  const [pending, setPending] = useState(false);
  const [sendFailed, setSendFailed] = useState(false);
  const stepRef = useRef<HTMLFieldSetElement>(null);
  const current = steps[step];
  const isLast = step === steps.length - 1;

  useEffect(() => {
    document.querySelector<HTMLElement>(".desk.fixed")?.scrollTo({ top: 0 });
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
  const toggleVote = (id: string) => set("voteIds", values.voteIds.includes(id) ? values.voteIds.filter((x) => x !== id) : [...values.voteIds, id]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    // 1개 이상 고르기는 HTML 속성으로 못 하므로 스크립트로 검사
    const extra =
      current === "dates" && values.dates.size === 0
        ? { dates: "가능한 날짜를 하루 이상 골라 주세요." }
        : current === "budget" && budgetIndex(values.budget) < 0
          ? { budget: "예산 구간을 하나 골라 주세요." }
          : current === "styles" && values.styles.length === 0
            ? { styles: "여행 스타일을 하나 이상 골라 주세요." }
            : {};
    if (!v.validate(stepRef.current, extra)) return;
    if (!isLast) return setStep(step + 1);
    setPending(true);
    setSendFailed(false);
    const ok = await onSubmit(values);
    if (!ok) setSendFailed(true);
    setPending(false);
  };

  const weekends = windowDates.filter((d) => [0, 5, 6].includes(weekday(d)));
  const months = [...new Set(windowDates.map((d) => Number(d.slice(5, 7))))];
  const monthText = months.length === 1 ? `${months[0]}월` : `${months[0]}~${months[months.length - 1]}월`;
  const desc: Record<StepId, string> = {
    dates: `가능한 날을 모두 눌러 주세요. 후보 시기는 ${monthText}이에요.`,
    budget: "교통·숙소·식비를 합친 금액이에요. 누가 얼마를 골랐는지는 보이지 않아요.",
    styles: "여러 개 골라도 돼요.",
    places: "방장이 올린 후보예요. 여러 곳 골라도 돼요.",
    depart: "첫날 출발 시간대를 골라 주세요.",
  };

  if (pending && isLast) {
    return (
      <SurveyShell>
        <section className="flex min-h-[50svh] flex-col items-center justify-center gap-4 text-center">
          <DotLoader />
          <p className="text-[15px] text-(--f-sub)">응답을 보내는 중이에요</p>
        </section>
      </SurveyShell>
    );
  }

  return (
    <SurveyShell>
      <form noValidate onSubmit={handleSubmit} onChangeCapture={v.clearOnChange} className="flex flex-col gap-9">
        <div className="space-y-6">
          <div>
            {step > 0 && (
              <button type="button" onClick={() => setStep(step - 1)} className="-ml-1 mb-3 flex h-8 items-center gap-1 rounded-lg px-1 text-sm font-medium text-(--f-sub) hover:text-(--f-text)">
                <Icon name="right" size={16} className="rotate-180" />
                이전
              </button>
            )}
            <ProgressBar step={step} total={steps.length} />
            <p className="mt-2.5 text-xs font-medium text-(--f-brand)">{step + 1} / {steps.length}</p>
          </div>

          <fieldset key={current} ref={stepRef} className="min-w-0 space-y-6">
            <legend className="sr-only">{STEP_TITLE[current]}</legend>
            <div className="space-y-2.5">
              <h2 className="text-[26px] font-bold leading-[1.4] tracking-[-0.02em]">{STEP_TITLE[current]}</h2>
              <p className="text-sm leading-[1.6] text-(--f-sub)">{desc[current]}</p>
            </div>

            {current === "dates" && (
              <>
                <div className="flex gap-2">
                  <button type="button" className={quick} onClick={() => set("dates", new Set(windowDates))}>
                    <Icon name="check" size={18} className="hidden sm:block" />전체 선택
                  </button>
                  <button type="button" className={quick} onClick={() => set("dates", new Set([...values.dates, ...weekends]))}>
                    <Icon name="calendar" size={18} className="hidden sm:block" />주말 추가
                  </button>
                  <button type="button" className={quick} onClick={() => set("dates", new Set())}>
                    <Icon name="refresh" size={18} className="hidden sm:block" />모두 해제
                  </button>
                </div>
                <SurveyCalendar dates={windowDates} selected={values.dates} onToggle={toggleDate} describedBy={v.errorId("dates")} />
                {values.dates.size > 0 && <p className="text-xs font-medium text-(--f-brand)">{values.dates.size}일 골랐어요</p>}
                <FieldError id={v.errorId("dates")} message={v.errors.dates} />
              </>
            )}

            {current === "budget" && (
              <>
                <div className="flex flex-col gap-2.5">
                  {BUDGET_CHOICES.map((o, i) => (
                    <ChoiceRow key={o.label} name="budget" label={o.label} checked={budgetIndex(values.budget) === i} onChange={() => { set("budget", o.value); v.setError("budget", undefined); }} />
                  ))}
                </div>
                <FieldError id={v.errorId("budget")} message={v.errors.budget} />
              </>
            )}

            {current === "styles" && (
              <>
                <div className="flex flex-wrap gap-2">
                  {(Object.keys(LABELS.style) as Style[]).map((s) => (
                    <ChipToggle key={s} name="styles" label={LABELS.style[s]} checked={values.styles.includes(s)} onChange={() => toggleStyle(s)} />
                  ))}
                </div>
                <FieldError id={v.errorId("styles")} message={v.errors.styles} />
              </>
            )}

            {current === "places" &&
              (options.length === 0 ? (
                <p className="text-sm text-(--f-sub)">아직 후보가 없어요. 이 단계는 건너뛰어도 돼요.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {options.map((o) => (
                    <ChipToggle key={o.id} name="votes" label={o.name} checked={values.voteIds.includes(o.id)} onChange={() => toggleVote(o.id)} />
                  ))}
                </div>
              ))}

            {current === "depart" && (
              <div className="flex flex-col gap-2.5">
                {(Object.keys(DEPART_CHOICE) as DepartSlot[]).map((s) => (
                  <ChoiceRow key={s} name="depart" label={DEPART_CHOICE[s]} checked={values.depart === s} onChange={() => set("depart", s)} />
                ))}
              </div>
            )}
          </fieldset>
        </div>

        {sendFailed && (
          <p role="alert" className="rounded-xl border border-(--f-err) bg-(--f-card) p-4 text-sm leading-[1.55] text-(--f-err)">
            응답을 보내지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.
          </p>
        )}

        <button type="submit" disabled={pending} className={primaryBtn}>
          {isLast ? (sendFailed ? "다시 보내기" : "응답 완료") : "다음"}
        </button>
      </form>
    </SurveyShell>
  );
}

// ───────── 완료 화면 ─────────

function DoneScreen({ onEdit, onDone }: { onEdit: () => void; onDone: () => void }) {
  const { data, me, supabase, run } = useRoomContext();
  const { trip } = data;
  const responded = new Set(data.responses.map((r) => r.user_id));
  const [proposing, setProposing] = useState(false);
  const [name, setName] = useState("");
  const [note, setNote] = useState("");

  const propose = async (e: FormEvent) => {
    e.preventDefault();
    const n = name.trim();
    if (!n) return setNote("제안할 여행지를 입력해 주세요.");
    if (data.options.some((o) => o.name === n)) return setNote(`"${n}"은(는) 이미 후보에 있어요.`);
    if (await run(() => addOption(supabase, trip.id, n))) {
      setNote(`"${n}"을(를) 후보에 올렸어요.`);
      setName("");
    }
  };

  return (
    <SurveyShell wide>
      <section className="flex flex-col items-center gap-5 pt-6 sm:pt-6" aria-labelledby="done-title">
        <span className="flex size-16 items-center justify-center rounded-full bg-(--f-brand-50) text-(--f-brand)" aria-hidden>
          <Icon name="check" size={32} />
        </span>
        <h2 id="done-title" className="text-center text-[28px] font-bold leading-[1.4] tracking-[-0.02em]">여행 참여자로 등록되었어요!</h2>

        <div className="w-full rounded-2xl border border-(--f-line) bg-(--f-card) px-5 py-2">
          <div className="flex items-start pb-2 pt-3 leading-normal">
            <h3 className="flex-1 text-base font-bold">참여자 {data.members.length}명</h3>
            <p className="text-xs text-(--f-sub)">{data.responses.length}명 응답</p>
          </div>
          <ul>
            {data.members.map((m) => {
              const done = responded.has(m.user_id);
              return (
                <li key={m.user_id} className="flex items-center gap-2.5 border-t border-(--f-line) py-3">
                  <span className={`flex size-8 items-center justify-center rounded-full text-xs font-medium ${done ? "bg-(--f-brand-50) text-(--f-brand)" : "bg-(--f-gray) text-(--f-sub)"}`} aria-hidden>
                    {m.display_name.slice(0, 1)}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">{m.display_name}{m.user_id === me ? " (나)" : ""}</span>
                  <span className={`rounded-lg px-2 py-[3px] text-xs font-medium leading-normal ${done ? "bg-(--f-ok-50) text-(--f-ok)" : "bg-(--f-gray) text-(--f-sub)"}`}>
                    {done ? "응답 완료" : "미응답"}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>

        <button type="button" onClick={onEdit} className="flex h-12 w-[168px] items-center justify-center gap-2 rounded-xl border border-(--f-line) bg-(--f-card) px-5 text-[15px] font-bold transition-colors hover:bg-(--f-gray)">
          <Icon name="refresh" size={18} />
          내 응답 고치기
        </button>

        {!trip.destination_fixed && (
          <div className="flex w-full flex-col items-center gap-2">
            <button type="button" onClick={() => setProposing((p) => !p)} aria-expanded={proposing} className="text-xs font-medium text-(--f-brand) underline underline-offset-2">
              다른 여행지 제안하기
            </button>
            {proposing && (
              <form onSubmit={propose} className="flex w-full max-w-[360px] items-center gap-2">
                <input
                  value={name}
                  onChange={(e) => { setName(e.target.value); setNote(""); }}
                  maxLength={30}
                  placeholder="예: 여수"
                  aria-label="제안할 여행지"
                  className="h-12 min-w-0 flex-1 rounded-xl border border-(--f-line) bg-(--f-card) px-4 text-[16px]"
                />
                <button type="submit" className="h-12 shrink-0 rounded-xl bg-(--f-brand) px-5 text-[15px] font-bold text-white">추가</button>
              </form>
            )}
            {note && <p role="status" className="text-xs text-(--f-sub)">{note}</p>}
          </div>
        )}
        <button type="button" onClick={onDone} className="text-xs font-medium text-(--f-sub) underline underline-offset-2">조율 현황 보기</button>
      </section>
    </SurveyShell>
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
