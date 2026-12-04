"use client";

// 조율 현황 아래쪽: 여행 스타일·출발 시간대 + 여행지 추천 (응답 현황·날짜·예산은 DeskDashboard 가 그린다)

import Reveal from "@/components/Reveal";
import { DEPART_LABEL } from "@/components/room/ResponseForm";
import { useRoomContext } from "@/components/room/RoomContext";
import { card, h2, h3, muted, secondaryButton } from "@/components/styles";
import type { Coordination } from "@/lib/coordinate";
import { addOption } from "@/lib/db";
import { formatEstimate, recommend } from "@/lib/recommend";
import { responsesOpen } from "@/lib/stage";
import { LABELS } from "@/types/trip";

/** 가로 막대 하나 */
function Bar({ label, value, max, highlight, extra }: { label: string; value: number; max: number; highlight?: boolean; extra?: string }) {
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-3">
        <span className="w-[88px] shrink-0 text-sm text-text-secondary">
          {label}
        </span>
        <div className="h-2 flex-1 rounded-full bg-surface-sunken" aria-hidden>
          <div className={`h-full rounded-full ${highlight ? "bg-brand-500" : "bg-brand-500/70"}`} style={{ width: `${max ? (value / max) * 100 : 0}%`, minWidth: value ? undefined : 1 }} />
        </div>
        <span className={`w-8 shrink-0 text-right text-sm font-semibold ${value ? "" : "text-text-secondary"}`}>{value}명</span>
      </div>
      {extra && <p className="pl-[100px] text-sm text-text-secondary">{extra}</p>}
    </div>
  );
}

export default function Dashboard({ c }: { c: Coordination }) {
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

  return (
    <div className="space-y-8">
      {/* 스타일·출발 시간대 */}
      <Reveal as="section" className={card} aria-labelledby="style-title">
        <h2 id="style-title" className={h2}>여행 스타일</h2>
        <div className="space-y-3">
          {c.styleCounts.map((s) => (
            <Bar key={s.style} label={LABELS.style[s.style]} value={s.count} max={c.responseCount} highlight={c.planStyles.includes(s.style)} />
          ))}
        </div>
        <p className={muted}>과반이 고른 스타일(없으면 1위)이 계획 만들기에 반영돼요.</p>
        <h3 className={h3}>선호 출발 시간대</h3>
        <ul className="flex flex-wrap gap-2 text-sm">
          {c.departCounts.map((d) => (
            <li key={d.slot} className="rounded-full bg-surface-sunken px-3 py-1">
              {DEPART_LABEL[d.slot]} <strong>{d.count}</strong>
            </li>
          ))}
        </ul>
      </Reveal>

      {/* 여행지 */}
      {!trip.destination_fixed && recs.length > 0 && (
        <Reveal as="section" className={card} aria-labelledby="place-title">
          <h2 id="place-title" className={h2}>여행지 추천</h2>
          {recs.length > 0 && (
            <div className="space-y-2">
              <h3 className={h3}>이런 여행지는 어때요?</h3>
              <p className={muted}>응답을 모은 기간·예산·스타일에 맞춘 추천이에요.</p>
              <ul className="space-y-2">
                {recs.map(({ destination: d, estimate, reasons }) => {
                  const listed = data.options.some((o) => o.name === d.name);
                  return (
                    <li key={d.name} className="flex items-start gap-3 rounded-lg border border-line p-3">
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <p className="font-semibold">
                          {d.name} <span className="text-sm font-normal text-text-tertiary">{formatEstimate(estimate)}</span>
                        </p>
                        <p className="text-sm">{d.summary}</p>
                        {reasons.length > 0 && <p className="text-xs text-brand-text">{reasons.join(" · ")}</p>}
                      </div>
                      {open && (
                        <button type="button" disabled={listed} className={secondaryButton} onClick={() => run(() => addOption(supabase, trip.id, d.name))}>
                          {listed ? "후보에 있음" : "후보에 올리기"}
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </Reveal>
      )}
    </div>
  );
}
