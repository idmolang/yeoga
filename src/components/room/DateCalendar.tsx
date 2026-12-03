// 후보 시기 달력. 두 가지 모드:
// - select: 가능한 날짜 다중 선택 (각 날짜가 checkbox, 키보드 Tab/Space 로 선택)
// - heat:   날짜별 가능 인원을 색 진하기로 표시

import { formatKDate, weekday } from "@/lib/date";

const WEEK = ["일", "월", "화", "수", "목", "금", "토"];

/** 날짜들을 "YYYY-MM" 달별로 묶기 */
function byMonth(dates: string[]) {
  const months = new Map<string, string[]>();
  for (const d of dates) months.set(d.slice(0, 7), [...(months.get(d.slice(0, 7)) ?? []), d]);
  return [...months.entries()];
}

const dayNum = (iso: string) => Number(iso.slice(8));

type Props =
  | { mode: "select"; dates: string[]; selected: Set<string>; onToggle: (date: string) => void; name: string; describedBy?: string }
  | { mode: "heat"; dates: string[]; counts: Map<string, number>; total: number; names?: Map<string, string[]> };

export default function DateCalendar(props: Props) {
  return (
    <div className="space-y-4">
      {byMonth(props.dates).map(([month, days]) => {
        const [y, m] = month.split("-").map(Number);
        const blanks = weekday(days[0]);
        return (
          <div key={month} className="space-y-1 rounded-2xl border border-line bg-surface p-4">
            <p className="pb-2 text-center text-lg font-semibold">
              {y}년 {m}월
            </p>
            <div className="grid grid-cols-7 text-center text-sm font-semibold text-text-secondary" aria-hidden>
              {WEEK.map((w, i) => (
                <span key={w} className={i === 0 ? "text-(--error)" : ""}>
                  {w}
                </span>
              ))}
            </div>
            <ul className="grid grid-cols-7">
              {Array.from({ length: blanks }, (_, i) => (
                <li key={`b${i}`} aria-hidden />
              ))}
              {days.map((date) => (
                <li key={date}>{props.mode === "select" ? <SelectCell {...props} date={date} /> : <HeatCell {...props} date={date} />}</li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

function SelectCell({
  date,
  selected,
  onToggle,
  name,
  describedBy,
}: Extract<Props, { mode: "select" }> & { date: string }) {
  const checked = selected.has(date);
  return (
    <label className="relative block cursor-pointer">
      <input
        type="checkbox"
        name={name}
        value={date}
        className="peer absolute inset-0 z-10 h-full w-full opacity-0"
        checked={checked}
        onChange={() => onToggle(date)}
        aria-label={formatKDate(date)}
        aria-describedby={describedBy}
      />
      <span className="mx-auto flex h-11 w-full max-w-10 items-center justify-center rounded-full text-[15px] transition-colors duration-(--dur-fast) peer-checked:bg-brand-600 peer-checked:font-semibold peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-1 peer-focus-visible:outline-brand-500">
        {dayNum(date)}
      </span>
    </label>
  );
}

function HeatCell({ date, counts, total, names }: Extract<Props, { mode: "heat" }> & { date: string }) {
  const n = counts.get(date) ?? 0;
  const ratio = total > 0 ? n / total : 0;
  const all = total > 0 && n === total;
  // 흰 글자는 진한 칸(60%↑)에서만 쓴다: 중간 농도에서 흰/검정 어느 쪽도 대비가 모자라서 농도 구간을 둘로 나눈다
  const strong = ratio >= 0.6;
  const alpha = strong ? 0.8 + ratio * 0.2 : 0.12 + ratio * 0.6;
  const who = names?.get(date) ?? [];
  const label = `${formatKDate(date)}: ${total}명 중 ${n}명 가능${who.length ? ` (${who.join(", ")})` : ""}`;
  return (
    <div
      title={label}
      className={`flex aspect-square flex-col items-center justify-center rounded-md bg-surface-sunken text-xs leading-tight ${
        strong ? "text-white" : ""
      } ${all ? "font-bold ring-2 ring-brand-700 dark:ring-brand-500" : ""}`}
      style={{ backgroundColor: ratio > 0 ? `rgba(165, 59, 41, ${alpha})` : undefined }}
    >
      <span className="sr-only">{label}</span>
      <span aria-hidden className="text-sm">{dayNum(date)}</span>
      <span aria-hidden className={ratio > 0 ? "" : "text-text-tertiary"}>
        {n}/{total}
      </span>
    </div>
  );
}
