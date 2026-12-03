"use client";

// F-01 방 만들기: 질문 4개를 한 단계씩 넘기는 단계형 폼 (Figma 남은 화면 v2 / 새 여행 만들기 1~4단계)
// "다음"은 현재 단계(fieldset)만 검사하고, Enter 키도 "다음"으로 동작한다.
// 오른쪽 패널에는 입력하는 대로 바뀌는 "친구들에게 이렇게 보여요" 초대 카드 미리보기를 보여 준다.

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import FieldError from "@/components/FieldError";
import FigmaIcon, { type FigmaIconName } from "@/components/room/desk/FigmaIcon";
import ShellPanel, { PanelFrame } from "@/components/shell/Panel";
import { btnPrimary, btnSecondary, fieldHint, fieldInput, fieldLabel, ScreenTitle } from "@/components/shell/ui";
import { addDays, formatKDateTight, formatKRangeTight, todayISO } from "@/lib/date";
import { createTrip, errorMessage, type NewTrip } from "@/lib/db";
import { createClient } from "@/lib/supabase/client";
import { useValidation } from "@/lib/validation";
import { LABELS, type Region } from "@/types/trip";

const STEPS = ["기본 정보", "후보 시기", "여행지", "응답 마감"];
const TITLES = ["어떤 여행이에요?", "언제쯤 가고 싶어요?", "여행지를 정했나요?", "언제까지 응답을 받을까요?"];
const MAX_CANDIDATES = 5;
const MAX_WINDOW_DAYS = 90;

function Stepper({ step }: { step: number }) {
  return (
    <ol className="flex items-center gap-2" aria-label="만들기 단계">
      {STEPS.map((label, i) => {
        const done = i < step;
        const now = i === step;
        return (
          <li key={label} className="flex min-w-0 flex-1 items-center gap-2 last:flex-none" aria-current={now ? "step" : undefined}>
            <span className="flex shrink-0 items-center gap-2">
              <span className={`flex size-7 items-center justify-center rounded-full text-xs font-medium ${done ? "bg-(--f-brand-100) text-(--f-brand)" : now ? "bg-(--f-brand) text-white" : "border-[1.5px] border-(--f-line) text-(--f-mute)"}`}>
                {done ? <FigmaIcon name="check" size={16} /> : i + 1}
              </span>
              <span className={`whitespace-nowrap text-sm leading-[1.6] ${now ? "font-medium text-(--f-text)" : done ? "text-(--f-sub)" : "text-(--f-mute)"}`}>{label}</span>
            </span>
            {i < STEPS.length - 1 && <span className={`h-0.5 min-w-3 flex-1 rounded-[1px] ${i < step ? "bg-(--f-brand-100)" : "bg-(--f-line)"}`} aria-hidden />}
          </li>
        );
      })}
    </ol>
  );
}

const chipBase = "inline-flex h-12 cursor-pointer items-center justify-center gap-1.5 rounded-full px-[18px] text-sm font-medium leading-[1.6] transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-(--f-brand)";
const chipOn = "border-[1.5px] border-(--f-brand) bg-(--f-brand-50) text-(--f-brand)";
const chipOff = "border border-(--f-line) bg-(--f-card) text-(--f-text) hover:bg-(--f-gray)";

function PreviewRow({ icon, label, value }: { icon: FigmaIconName; label: string; value: string }) {
  const empty = value === "아직 정하지 않았어요";
  return (
    <div className="flex items-start gap-2 text-xs leading-normal">
      <FigmaIcon name={icon} size={18} className="text-(--f-panel-sub)" />
      <span className="w-[72px] shrink-0 pt-px text-(--f-panel-sub)">{label}</span>
      <span className={`min-w-0 flex-1 pt-px ${empty ? "text-(--f-panel-sub)" : "font-medium text-white"}`}>{value}</span>
    </div>
  );
}

function InvitePreview({ form, host }: { form: NewTrip; host: string }) {
  const cands = form.candidates.map((c) => c.trim()).filter(Boolean);
  const dest = form.destinationFixed ? form.destination.trim() : cands.join(" · ");
  const none = "아직 정하지 않았어요";
  return (
    <PanelFrame title="친구들에게 이렇게 보여요" desc="적는 대로 초대 카드가 바뀌어요.">
      <div className="flex flex-col gap-3 rounded-2xl bg-(--f-panel-card) p-5">
        <p className="text-xs leading-normal text-(--f-panel-sub)">여행에 초대받았어요</p>
        <p className="truncate text-lg font-bold leading-[1.45]">{form.name.trim() || "여행 이름"}</p>
        <PreviewRow icon="trip" label="방장" value={host} />
        <PreviewRow icon="schedule" label="후보 시기" value={form.windowStart && form.windowEnd ? formatKRangeTight(form.windowStart, form.windowEnd) : none} />
        <PreviewRow icon="plane" label="여행지 후보" value={dest || none} />
        <PreviewRow icon="clock" label="응답 마감" value={form.deadline ? formatKDateTight(form.deadline) : none} />
        <span className="mt-1 flex h-10 items-center justify-center rounded-xl bg-(--f-brand) text-xs font-bold">참여하기</span>
      </div>
    </PanelFrame>
  );
}

export default function CreateTripForm({ defaultHostName }: { defaultHostName: string }) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const v = useValidation("create");
  const today = todayISO();
  const [step, setStep] = useState(0);
  const [pending, setPending] = useState(false);
  const [draft, setDraft] = useState<string | null>(null); // "+ 후보 추가" 입력 중인 값
  const [form, setForm] = useState<NewTrip>({
    name: "",
    hostName: defaultHostName,
    region: "domestic",
    windowStart: "",
    windowEnd: "",
    destinationFixed: false,
    destination: "",
    candidates: [],
    deadline: "",
  });
  const fieldsetRef = useRef<HTMLFieldSetElement>(null);

  // 단계가 바뀌면 첫 입력 칸으로 포커스
  useEffect(() => {
    fieldsetRef.current?.querySelector<HTMLElement>("input:not([type=radio]), select, textarea")?.focus({ preventScroll: true });
  }, [step]);

  const set = <K extends keyof NewTrip>(key: K, value: NewTrip[K]) => setForm((prev) => ({ ...prev, [key]: value }));

  const isLast = step === STEPS.length - 1;
  const deadlineMax = form.windowStart || undefined; // 후보 시기가 시작되기 전까지

  const addCandidate = () => {
    const value = (draft ?? "").trim();
    if (!value) return setDraft(null);
    if (form.candidates.includes(value)) return v.setError("candidateDraft", "같은 후보가 이미 들어 있어요.");
    set("candidates", [...form.candidates, value]);
    setDraft(null);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (draft !== null && draft.trim()) return addCandidate(); // 입력 중인 후보가 있으면 Enter 는 후보 추가
    if (!v.validate(fieldsetRef.current)) return;

    if (!isLast) {
      if (step === 2 && !form.deadline && form.windowStart) {
        const suggested = addDays(today, 3);
        set("deadline", suggested < form.windowStart ? suggested : form.windowStart);
      }
      setStep(step + 1);
      return;
    }

    setPending(true);
    try {
      const code = await createTrip(supabase, {
        ...form,
        name: form.name.trim(),
        hostName: form.hostName.trim(),
        destination: form.destination.trim(),
        candidates: form.destinationFixed ? [] : form.candidates,
      });
      router.push(`/t/${code}?created=1`);
    } catch (err) {
      v.setError("deadline", errorMessage(err));
      setPending(false);
    }
  };

  const summary: [string, string][] = [
    ["여행 이름", form.name.trim()],
    ["국내 · 해외", LABELS.region[form.region]],
    ["후보 시기", form.windowStart && form.windowEnd ? formatKRangeTight(form.windowStart, form.windowEnd) : "-"],
    ["여행지", form.destinationFixed ? form.destination.trim() || "-" : form.candidates.length > 0 ? `후보 ${form.candidates.length}곳을 친구들과 투표 (${form.candidates.join(" · ")})` : "아직 정하지 않았어요"],
  ];

  return (
    <div className="flex max-w-[640px] flex-col gap-6">
      <ScreenTitle title="새 여행 만들기" sub="지금 정해진 것만 적어도 돼요. 나머지는 친구들 응답으로 정해요." />
      <Stepper step={step} />

      <form noValidate onSubmit={handleSubmit} onChangeCapture={v.clearOnChange} className="flex flex-col gap-6">
        <fieldset key={step} ref={fieldsetRef} className="flex min-w-0 flex-col gap-6 rounded-2xl border border-(--f-line) bg-(--f-card) p-7">
          <legend className="sr-only">{TITLES[step]}</legend>
          <h2 className="text-lg font-bold leading-[1.45] tracking-[-0.005em]" aria-hidden>{TITLES[step]}</h2>

          {step === 0 && (
            <>
              <div className="flex flex-col gap-2">
                <label htmlFor="create-name" className={fieldLabel}>여행 이름</label>
                <input id="create-name" {...v.field("name")} className={fieldInput} required maxLength={30} placeholder="예) 겨울 부산 여행" value={form.name} onChange={(e) => set("name", e.target.value)} />
                <FieldError id={v.errorId("name")} message={v.errors.name} />
                <p className={fieldHint}>친구들에게 보이는 이름이에요. 1~30자</p>
              </div>
              <div className="flex flex-col gap-2" role="radiogroup" aria-label="국내·해외">
                <span className={fieldLabel}>국내 · 해외</span>
                <div className="flex flex-wrap gap-2">
                  {(Object.keys(LABELS.region) as Region[]).map((r) => (
                    <label key={r} className={`${chipBase} ${form.region === r ? chipOn : chipOff}`}>
                      <input type="radio" className="sr-only" name="region" required checked={form.region === r} onChange={() => set("region", r)} />
                      {form.region === r && <FigmaIcon name="check" size={16} />}
                      {LABELS.region[r]}
                    </label>
                  ))}
                </div>
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <label htmlFor="create-start" className={fieldLabel}>시작</label>
                  <input id="create-start" {...v.field("windowStart")} type="date" className={fieldInput} required min={today} value={form.windowStart} onChange={(e) => set("windowStart", e.target.value)} />
                  <FieldError id={v.errorId("windowStart")} message={v.errors.windowStart} />
                </div>
                <span className="hidden pb-3 text-sm text-(--f-sub) sm:block" aria-hidden>~</span>
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <label htmlFor="create-end" className={fieldLabel}>끝</label>
                  <input
                    id="create-end"
                    {...v.field("windowEnd")}
                    type="date"
                    className={fieldInput}
                    required
                    min={form.windowStart || today}
                    max={form.windowStart ? addDays(form.windowStart, MAX_WINDOW_DAYS) : undefined}
                    value={form.windowEnd}
                    onChange={(e) => set("windowEnd", e.target.value)}
                  />
                  <FieldError id={v.errorId("windowEnd")} message={v.errors.windowEnd} />
                </div>
              </div>
              <p className={fieldHint}>친구들은 이 기간 안에서 되는 날을 골라요. 넓게 잡을수록 맞추기 쉬워요 (최대 90일).</p>
            </>
          )}

          {step === 2 && (
            <>
              <div className="flex flex-col gap-2.5" role="radiogroup" aria-label="여행지를 정했나요?">
                {[
                  [true, "이미 정했어요"],
                  [false, "아직이에요. 후보를 올리고 친구들과 투표할게요"],
                ].map(([value, label]) => {
                  const on = form.destinationFixed === value;
                  return (
                    <label key={String(value)} className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-xl px-5 text-sm font-medium leading-[1.6] focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-(--f-brand) ${on ? "border-[1.5px] border-(--f-brand) bg-(--f-brand-50) text-(--f-brand)" : "border border-(--f-line) bg-(--f-card) text-(--f-text)"}`}>
                      <input type="radio" className="sr-only" name="destinationFixed" required checked={on} onChange={() => set("destinationFixed", value as boolean)} />
                      <span className="min-w-0 flex-1">{label as string}</span>
                      <span className={`flex size-[22px] shrink-0 items-center justify-center rounded-full ${on ? "bg-(--f-brand) text-white" : "border-[1.5px] border-(--f-line)"}`}>{on && <FigmaIcon name="check" size={14} />}</span>
                    </label>
                  );
                })}
              </div>

              {form.destinationFixed ? (
                <div className="flex flex-col gap-2">
                  <label htmlFor="create-dest" className={fieldLabel}>여행지</label>
                  <input id="create-dest" {...v.field("destination")} className={fieldInput} required maxLength={30} placeholder="예) 부산" value={form.destination} onChange={(e) => set("destination", e.target.value)} />
                  <FieldError id={v.errorId("destination")} message={v.errors.destination} />
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <span className={fieldLabel}>여행지 후보</span>
                  <div className="flex flex-wrap gap-2">
                    {form.candidates.map((c) => (
                      <span key={c} className={`${chipBase} ${chipOn} cursor-default`}>
                        <FigmaIcon name="check" size={16} />
                        {c}
                        <button type="button" aria-label={`${c} 지우기`} className="-mr-1 flex size-6 items-center justify-center rounded-full hover:bg-white/60" onClick={() => set("candidates", form.candidates.filter((x) => x !== c))}>
                          <FigmaIcon name="close" size={14} />
                        </button>
                      </span>
                    ))}
                    {draft === null && form.candidates.length < MAX_CANDIDATES && (
                      <button type="button" className={`${chipBase} ${chipOff}`} onClick={() => setDraft("")}>+ 후보 추가</button>
                    )}
                  </div>
                  {draft !== null && (
                    <div className="flex gap-2">
                      <input
                        name="candidateDraft"
                        aria-label="여행지 후보 이름"
                        className={fieldInput}
                        maxLength={30}
                        placeholder="예) 강릉"
                        autoFocus
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        onKeyDown={(e) => { if (e.key === "Escape") setDraft(null); }}
                      />
                      <button type="button" className={`${btnSecondary} shrink-0`} onClick={addCandidate}>추가</button>
                    </div>
                  )}
                  <FieldError id={v.errorId("candidateDraft")} message={v.errors.candidateDraft} />
                  <p className={fieldHint}>최대 5개. 비워 두어도 돼요. 친구들도 응답하면서 제안할 수 있어요.</p>
                </div>
              )}
            </>
          )}

          {step === 3 && (
            <>
              <div className="flex flex-col gap-2">
                <label htmlFor="create-deadline" className={fieldLabel}>응답 마감일</label>
                <input id="create-deadline" {...v.field("deadline")} type="date" className={fieldInput} required min={today} max={deadlineMax} value={form.deadline} onChange={(e) => set("deadline", e.target.value)} />
                <FieldError id={v.errorId("deadline")} message={v.errors.deadline} />
                <p className={fieldHint}>마감이 지나면 새 응답을 받지 않아요. 후보 시기가 시작되기 전까지 정해야 해요.</p>
              </div>
              <dl className="flex flex-col gap-2 rounded-xl bg-(--f-gray) p-5">
                <p className="pb-1 text-base font-bold leading-normal">만들기 전에 확인해요</p>
                {summary.map(([k, val]) => (
                  <div key={k} className="flex gap-4 text-sm leading-[1.6]">
                    <dt className="w-24 shrink-0 text-(--f-sub)">{k}</dt>
                    <dd className="min-w-0 flex-1 font-medium">{val}</dd>
                  </div>
                ))}
              </dl>
            </>
          )}
        </fieldset>

        <div className="flex items-center gap-3">
          <span className="flex-1 text-xs font-medium leading-normal text-(--f-sub)">{step + 1} / {STEPS.length}</span>
          {step > 0 && <button type="button" onClick={() => setStep(step - 1)} className={`${btnSecondary} w-24`}>이전</button>}
          <button type="submit" disabled={pending} className={`${btnPrimary} ${isLast ? "min-w-[154px]" : "w-24"}`}>
            {isLast ? (pending ? "만드는 중…" : "초대 링크 만들기") : "다음"}
          </button>
        </div>
      </form>

      <ShellPanel inline>
        <InvitePreview form={form} host={form.hostName} />
      </ShellPanel>
    </div>
  );
}
