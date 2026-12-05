"use client";

// PC 조율 현황 (Figma 방장 / 조율 현황): 날짜 달력 히트맵 + 예산 구간 분포 + 여행지 투표 결과

import { cardBox, cardHead, PageTitle } from "@/components/room/desk/ui";
import { bucketCounts } from "@/components/room/desk/format";
import { DEPART_LABEL } from "@/components/room/ResponseForm";
import { useRoomContext } from "@/components/room/RoomContext";
import { btnSecondary } from "@/components/shell/ui";
import { addOption } from "@/lib/db";
import { formatEstimate, recommend } from "@/lib/recommend";
import { responsesOpen } from "@/lib/stage";
import { LABELS } from "@/types/trip";
import type { Coordination } from "@/lib/coordinate";
import { weekday } from "@/lib/date";
import { dayColor, useHolidays } from "@/lib/useHolidays";

const WEEK = ["일", "월", "화", "수", "목", "금", "토"];

/** 응답한 사람 수에 따른 칸 색 구간 */
function tone(count: number, total: number) {
  if (count === 0) return { bg: "bg-(--f-gray)", text: "", all: false };
  if (total > 0 && count >= total) return { bg: "bg-(--f-brand)", text: "text-white", all: true };
  if (total >= 3 && count === total - 1) return { bg: "bg-(--f-brand-100)", text: "", all: false };
  return { bg: "bg-(--f-brand-50)", text: "", all: false };
}

function Heatmap({ c }: { c: Coordination }) {
  const { nameOf } = useRoomContext();
  const total = c.responseCount;
  const holidays = useHolidays(c.days.map((d) => d.date));
  const months = new Map<string, typeof c.days>();
  for (const d of c.days) months.set(d.date.slice(0, 7), [...(months.get(d.date.slice(0, 7)) ?? []), d]);

  const legend: [string, string][] = [["bg-(--f-gray)", "0명"]];
  if (total >= 1) legend.push(["bg-(--f-brand-50)", total >= 3 ? `1~${total - 2 || 1}명`.replace(/^1~1명$/, "1명") : "1명"]);
  if (total >= 3) legend.push(["bg-(--f-brand-100)", `${total - 1}명`]);
  if (total >= 2) legend.push(["bg-(--f-brand)", `${total}명 모두`]);
  else if (total === 1) legend[1] = ["bg-(--f-brand)", "1명 모두"];

  return (
    <section className={`${cardBox} space-y-3.5`} aria-label="날짜별 가능한 사람">
      {cardHead("날짜별 가능한 사람", `${[...months.keys()].map((m) => `${m.slice(0, 4)}년 ${Number(m.slice(5))}월`).join(" · ")} · 응답 ${total}명`)}
      <ul className="flex gap-3.5" aria-label="범례">
        {legend.map(([bg, label]) => (
          <li key={label} className="flex items-center gap-1.5 text-xs text-(--f-sub)">
            <span className={`size-3.5 rounded ${bg}`} aria-hidden />
            {label}
          </li>
        ))}
      </ul>
      {[...months.entries()].map(([month, days]) => (
        <div key={month} className="space-y-1.5">
          {months.size > 1 && <p className="text-sm font-medium">{month.slice(0, 4)}년 {Number(month.slice(5))}월</p>}
          <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-medium text-(--f-mute)" aria-hidden>
            {WEEK.map((w, i) => <span key={w} className={i === 0 ? "text-red-500" : i === 6 ? "text-blue-500" : ""}>{w}</span>)}
          </div>
          <ul className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: weekday(days[0].date) }, (_, i) => <li key={`b${i}`} aria-hidden />)}
            {days.map((d) => {
              const n = d.available.length;
              const t = tone(n, total);
              const who = d.available.map(nameOf).join(", ");
              const hName = holidays[d.date];
              const color = t.all ? "" : dayColor(weekday(d.date), !!hName);
              return (
                <li
                  key={d.date}
                  title={n ? `${Number(d.date.slice(5, 7))}월 ${Number(d.date.slice(8))}일${hName ? ` ${hName}` : ""}: ${who}` : hName}
                  aria-label={hName ? `${Number(d.date.slice(5, 7))}월 ${Number(d.date.slice(8))}일 ${hName}, 공휴일` : undefined}
                  className={`flex h-[49.6px] flex-col justify-between rounded-lg px-2 py-1.5 text-xs leading-normal ${t.bg} ${t.text || "text-(--f-text)"}`}
                >
                  <span className={`flex items-center gap-1 font-medium ${color}`}>
                    {Number(d.date.slice(8))}
                    {hName && <span className={`size-1 rounded-full ${t.all ? "bg-white" : "bg-red-500"} 2xl:hidden`} aria-hidden />}
                    {hName && <span className="hidden max-w-16 truncate text-[10px] font-normal 2xl:inline">{hName}</span>}
                  </span>
                  <span className={`text-right ${t.text || "text-(--f-sub)"}`}>{n ? `${n}명` : "—"}</span>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </section>
  );
}

function Rows({ rows, labelW, highlightTop }: { rows: { label: string; count: number; fill: number }[]; labelW: string; highlightTop: number }) {
  return (
    <div className="space-y-3">
      {rows.map((r) => {
        const hi = r.count > 0 && r.count === highlightTop;
        return (
          <div key={r.label} className="flex items-center gap-3">
            <span className={`shrink-0 text-sm ${labelW} ${hi ? "font-medium text-(--f-text)" : "text-(--f-sub)"}`}>{r.label}</span>
            <div className="h-2.5 flex-1 overflow-hidden rounded-[5px] bg-(--f-gray)">
              <div className={`h-full rounded-[5px] ${hi ? "bg-(--f-brand)" : "bg-(--f-brand-100)"}`} style={{ width: `${Math.max(r.fill * 100, 0.4)}%` }} />
            </div>
            <span className={`w-8 shrink-0 text-right text-xs font-medium ${hi ? "text-(--f-brand)" : "text-(--f-sub)"}`}>{r.count}명</span>
          </div>
        );
      })}
    </div>
  );
}

/** 조율 현황 아래쪽: 여행 스타일·출발 시간대 + 여행지 추천 (예산 구간 분포 카드와 같은 모양) */
function StylesAndPicks({ c }: { c: Coordination }) {
  const { data, supabase, run } = useRoomContext();
  const { trip } = data;
  const open = responsesOpen(trip);
  // F-07: 여행지가 미정이면 응답 집계(추천 기간·예산·스타일)로 후보 추천
  const best = c.periods[0] ?? c.fallback;
  const recs =
    !trip.destination_fixed && c.responseCount > 0 && best
      ? recommend({ region: trip.region, startDate: best.start, endDate: best.end, budgetPerPerson: c.budget.recommended, styles: c.planStyles })
      : [];
  if (c.responseCount === 0) return null;
  const maxS = Math.max(...c.styleCounts.map((s) => s.count), 0);

  return (
    <>
      <section className={`${cardBox} space-y-3`} aria-label="여행 스타일">
        {cardHead("여행 스타일", "과반이 고른 스타일(없으면 1위)이 계획에 반영돼요")}
        <Rows
          rows={c.styleCounts.map((s) => ({ label: LABELS.style[s.style], count: s.count, fill: c.responseCount ? s.count / c.responseCount : 0 }))}
          labelW="w-24"
          highlightTop={maxS}
        />
        <div className="space-y-2 border-t border-(--f-line) pt-3">
          <p className="text-sm font-medium text-(--f-text)">선호 출발 시간대</p>
          <ul className="flex flex-wrap gap-2">
            {c.departCounts.map((d) => (
              <li key={d.slot} className="rounded-lg bg-(--f-gray) px-2.5 py-1 text-xs font-medium text-(--f-sub)">
                {DEPART_LABEL[d.slot]} <span className="text-(--f-text)">{d.count}명</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
      {recs.length > 0 && (
        <section className={`${cardBox} space-y-3`} aria-label="여행지 추천">
          {cardHead("이런 여행지는 어때요?", "기간·예산·스타일에 맞춘 추천")}
          <ul className="space-y-2">
            {recs.map(({ destination: d, estimate, reasons }) => {
              const listed = data.options.some((o) => o.name === d.name);
              return (
                <li key={d.name} className="flex flex-col gap-3 rounded-xl border border-(--f-line) bg-(--f-bg) p-3.5 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1 space-y-0.5 text-sm">
                    <p className="font-bold text-(--f-text)">
                      {d.name} <span className="text-xs font-normal text-(--f-mute)">{formatEstimate(estimate)}</span>
                    </p>
                    <p className="text-(--f-sub)">{d.summary}</p>
                    {reasons.length > 0 && <p className="text-xs text-(--f-brand)">{reasons.join(" · ")}</p>}
                  </div>
                  {open && (
                    <button type="button" disabled={listed} className={btnSecondary} onClick={() => run(() => addOption(supabase, trip.id, d.name))}>
                      {listed ? "후보에 있음" : "후보에 올리기"}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </>
  );
}

export default function DeskDashboard({ c, onRespond }: { c: Coordination; onRespond: () => void }) {
  const { data, me } = useRoomContext();
  const answered = data.responses.some((r) => r.user_id === me);
  const waiting = data.members.filter((m) => !c.responders.includes(m.user_id)).map((m) => m.display_name);
  const buckets = bucketCounts(data.responses.map((r) => r.budget));
  const maxB = Math.max(...buckets.map((b) => b.count), 0);
  const maxV = Math.max(...c.destinations.map((d) => d.voters.length), 0);

  return (
    <>
      <PageTitle
        title="조율 현황"
        sub={`응답한 ${c.responseCount}명 기준이에요.${waiting.length ? ` 아직 응답하지 않은 사람: ${waiting.join(", ")}` : ""}`}
        action={
          <button type="button" onClick={onRespond} className="h-10 shrink-0 rounded-xl bg-(--f-brand-50) px-4 text-sm font-bold text-(--f-brand) hover:brightness-95">
            {answered ? "내 응답 고치기" : "응답하기"}
          </button>
        }
      />
      {c.responseCount === 0 ? (
        <p className="rounded-2xl border border-(--f-line) bg-(--f-card) p-6 text-sm text-(--f-sub)">아직 응답이 없어요. 친구를 초대하고 응답을 기다려 주세요.</p>
      ) : (
        <>
          <Heatmap c={c} />
          <div className="flex flex-col items-stretch gap-6 lg:flex-row lg:items-start">
            <section className={`${cardBox} min-w-0 flex-1 space-y-3`} aria-label="예산 구간 분포">
              {cardHead("예산 구간 분포", "1인 · 이름은 안 보여요")}
              <Rows
                rows={buckets.map((b) => ({ label: b.label, count: b.count, fill: maxB ? b.count / maxB : 0 }))}
                labelW="w-24"
                highlightTop={maxB}
              />
            </section>
            {!data.trip.destination_fixed && (
              <section className={`${cardBox} min-w-0 flex-1 space-y-3`} aria-label="여행지 투표 결과">
                {cardHead("여행지 투표 결과", "여러 곳 투표 가능")}
                {c.destinations.length === 0 ? (
                  <p className="text-sm text-(--f-sub)">아직 후보가 없어요. 응답할 때 여행지를 제안할 수 있어요.</p>
                ) : (
                  <Rows
                    rows={c.destinations.map((d) => ({ label: d.option.name, count: d.voters.length, fill: c.responseCount ? d.voters.length / c.responseCount : 0 }))}
                    labelW="w-12"
                    highlightTop={maxV}
                  />
                )}
              </section>
            )}
          </div>
        </>
      )}
      <StylesAndPicks c={c} />
    </>
  );
}
