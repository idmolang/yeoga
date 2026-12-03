"use client";

// F-06 조율 대시보드 (+ F-07 여행지 후보 추천)

import { useState } from "react";
import BottomCTA from "@/components/BottomCTA";
import BottomSheet from "@/components/BottomSheet";
import EmptyState from "@/components/EmptyState";
import Intro from "@/components/Intro";
import Reveal from "@/components/Reveal";
import DateCalendar from "@/components/room/DateCalendar";
import { DEPART_LABEL } from "@/components/room/ResponseForm";
import { useRoomContext } from "@/components/room/RoomContext";
import { badge, badgeTone, card, h2, h3, muted, pageDesc, pageTitle, primaryButtonXl, row, secondaryButton, subtleBox } from "@/components/styles";
import type { Coordination, Period } from "@/lib/coordinate";
import { formatKDate } from "@/lib/date";
import { inviteMessage, inviteUrl } from "@/lib/share";
import { addOption, updateTrip } from "@/lib/db";
import { formatEstimate, recommend } from "@/lib/recommend";
import { responsesOpen } from "@/lib/stage";
import { LABELS } from "@/types/trip";

const won = (n: number) => `${Math.round(n).toLocaleString("ko-KR")}원`;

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

/** desk: PC 레이아웃에서는 응답 현황·날짜·예산·득표를 DeskDashboard 가 그리고, 여기서는 스타일·여행지 추천만 보여 준다 */
export default function Dashboard({ c, onConfirm, desk }: { c: Coordination; onConfirm: () => void; desk?: boolean }) {
  const { data, isHost, supabase, run, nameOf } = useRoomContext();
  const [closeOpen, setCloseOpen] = useState(false);
  const { trip } = data;
  const open = responsesOpen(trip);
  const waiting = data.members.filter((m) => !c.responders.includes(m.user_id));
  const deadlinePassed = trip.status === "collecting" && !open;

  const [notice, setNotice] = useState("");
  const copyInvite = async () => {
    try {
      await navigator.clipboard.writeText(inviteMessage(trip, inviteUrl(window.location.origin, trip.invite_code)));
      setNotice("초대 문구를 복사했어요");
    } catch {
      setNotice("복사하지 못했어요. 초대 화면에서 직접 복사해 주세요.");
    }
    setTimeout(() => setNotice(""), 2400);
  };
  const toast = notice && (
    <p role="status" className="fixed inset-x-0 bottom-36 z-40 mx-auto w-fit max-w-[90%] rounded-xl bg-foreground px-5 py-3 text-[15px] font-semibold text-background shadow-lg">
      {notice}
    </p>
  );

  const periodText = (p: Period) => `${formatKDate(p.start)} ~ ${formatKDate(p.end)} (${p.days - 1}박 ${p.days}일)`;

  // F-07: 여행지가 미정이면 응답 집계(추천 기간·예산·스타일)로 후보 추천
  const best = c.periods[0] ?? c.fallback;
  const recs =
    !trip.destination_fixed && c.responseCount > 0 && best
      ? recommend({ region: trip.region, startDate: best.start, endDate: best.end, budgetPerPerson: c.budget.recommended, styles: c.planStyles })
      : [];

  if (desk && c.responseCount === 0) return null;
  if (c.responseCount === 0) {
    return (
      <div className="space-y-6">
        <EmptyState icon="calendar" title="아직 아무도 응답하지 않았어요">
          초대 문구를 단톡방에 한 번 더 보내 볼까요? 응답이 모이면 여기에 정리돼요.
        </EmptyState>
        <div className="flex justify-center">
          <button type="button" className={`${secondaryButton} min-h-12 px-8`} onClick={copyInvite}>초대 문구 복사</button>
        </div>
        {toast}
        {isHost && (
          <BottomCTA note="1명 이상 응답하면 확정할 수 있어요">
            <button type="button" disabled className={`${primaryButtonXl} w-full`}>이대로 확정하기</button>
          </BottomCTA>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {toast}
      {!desk && (<>
      <Intro as="header" className="space-y-2">
        <div className="flex items-center gap-2">
          {isHost && <span className="rounded-lg bg-surface-sunken px-2 py-1 text-sm font-semibold text-text-secondary">방장</span>}
          <span className="text-sm text-text-secondary">응답 마감 {formatKDate(trip.response_deadline)}{trip.status === "closed" ? " · 방장이 마감했어요" : deadlinePassed ? " · 마감일이 지났어요" : ""}</span>
        </div>
        <h2 className={pageTitle}>{c.responseCount}/{c.memberCount}명이 응답했어요</h2>
        <p className={pageDesc}>
          {waiting.length > 0 ? `${waiting.length}명만 더 응답하면 모두 모여요.${isHost ? " 지금 확정해도 돼요." : ""}` : "모두 응답했어요."}
        </p>
        <div className="h-2 rounded-full bg-surface-sunken" aria-hidden>
          <div className="h-full rounded-full bg-brand-500" style={{ width: `${c.memberCount ? (c.responseCount / c.memberCount) * 100 : 0}%` }} />
        </div>
      </Intro>

      {/* 응답 현황 */}
      <Reveal as="section" className={`${card} !space-y-0`} aria-labelledby="status-title">
        <h2 id="status-title" className="pb-1 text-sm font-semibold text-text-secondary">응답 현황</h2>
        <ul>
          {data.members.map((m) => {
            const done = c.responders.includes(m.user_id);
            return (
              <li key={m.user_id} className="flex items-center gap-3 py-3">
                <span className={`flex size-10 shrink-0 items-center justify-center rounded-full text-[15px] font-semibold ${done ? "bg-brand-50 text-brand-text" : "bg-surface-sunken text-text-secondary"}`} aria-hidden>
                  {m.display_name.slice(0, 1)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-semibold">{m.display_name}</span>
                  <span className="block truncate text-sm text-text-secondary">{m.user_id === trip.host_id ? "방장 · " : ""}{done ? "응답했어요" : "아직 응답하지 않았어요"}</span>
                </span>
                <span className={`shrink-0 text-sm font-semibold ${done ? "text-brand-text" : "text-(--error)"}`}>{done ? "응답 완료" : "미응답"}</span>
              </li>
            );
          })}
        </ul>
        {waiting.length > 0 && (
          <button type="button" className={`${secondaryButton} mt-2 min-h-12 w-full`} onClick={copyInvite}>
            미응답자에게 보낼 초대 문구 복사
          </button>
        )}
        {isHost &&
          (trip.status === "collecting" ? (
            <button type="button" className={`${secondaryButton} mt-2 min-h-12 w-full`} onClick={() => setCloseOpen(true)}>
              응답 마감하기
            </button>
          ) : (
            <button type="button" className={`${secondaryButton} mt-2 min-h-12 w-full`} onClick={() => run(() => updateTrip(supabase, trip.id, { status: "collecting" }))}>
              응답 다시 받기
            </button>
          ))}
      </Reveal>
      </>)}

      <BottomSheet open={closeOpen} onClose={() => setCloseOpen(false)} title="응답을 마감할까요?">
        <p className={pageDesc}>참여자가 더 이상 응답을 고칠 수 없어요.</p>
        <div className="space-y-3">
          <button
            type="button"
            className={`${primaryButtonXl} w-full`}
            onClick={() => {
              setCloseOpen(false);
              run(() => updateTrip(supabase, trip.id, { status: "closed" }));
            }}
          >
            응답 마감하기
          </button>
          <button type="button" className={`${secondaryButton} min-h-12 w-full`} onClick={() => setCloseOpen(false)}>
            취소
          </button>
        </div>
      </BottomSheet>

      {c.responseCount === 0 ? (
        <EmptyState title="아직 응답이 없어요">친구를 초대하고 응답을 기다려 주세요.</EmptyState>
      ) : (
        <>
          {!desk && (<>
          {/* 날짜 */}
          <Reveal as="section" className={card} aria-labelledby="dates-title">
            <h2 id="dates-title" className={h2}>날짜</h2>
            {c.periods.length > 0 ? (
              <div className="space-y-2">
                <h3 className={h3}>응답한 친구 모두 가능한 기간</h3>
                <ol className="divide-y divide-line">
                  {c.periods.map((p, i) => (
                    <li key={p.start} className="flex items-center gap-3 py-3 text-sm">
                      <span className={`${badge} ${i === 0 ? badgeTone.sky : badgeTone.gray}`}>{i === 0 ? "추천" : `${i + 1}순위`}</span>
                      {periodText(p)}
                    </li>
                  ))}
                </ol>
              </div>
            ) : c.fallback ? (
              <div className={`${subtleBox} space-y-1`}>
                <p className="font-semibold">응답한 친구 모두 가능한 연속 기간이 없어요. 차선 기간:</p>
                <p>{periodText(c.fallback)} · {c.fallback.count}명 가능</p>
                <p className="text-red-600 dark:text-red-400">빠지는 사람: {c.fallback.missing.map(nameOf).join(", ")}</p>
              </div>
            ) : (
              <p className={muted}>가능한 날짜가 겹치지 않아요.</p>
            )}
            <DateCalendar
              mode="heat"
              dates={c.days.map((d) => d.date)}
              counts={new Map(c.days.map((d) => [d.date, d.available.length]))}
              names={new Map(c.days.map((d) => [d.date, d.available.map(nameOf)]))}
              total={c.responseCount}
            />
            <p className={muted}>색이 진할수록 가능한 사람이 많아요. 테두리는 응답한 친구 모두 가능한 날이에요. 미응답자는 아직 포함되지 않았어요.</p>
          </Reveal>

          {/* 예산 */}
          <Reveal as="section" className={card} aria-labelledby="budget-title">
            <h2 id="budget-title" className={h2}>1인 예산</h2>
            <div className="space-y-1 rounded-lg bg-brand-50 px-4 py-4">
              <p className="text-sm text-brand-text">추천 1인 예산</p>
              <p className="text-[28px] font-bold leading-tight tabular-nums tracking-[-0.02em] text-brand-text">{won(c.budget.recommended)}</p>
              <p className={muted}>중간값을 1만 원 단위로 내리고, 최소값보다 낮아지지 않게 정했어요.</p>
            </div>
            <dl className="divide-y divide-line">
              {[["최소", c.budget.min], ["중간값", c.budget.median], ["최대", c.budget.max]].map(([label, value]) => (
                <div key={label as string} className={row}>
                  <dt className={muted}>{label}</dt>
                  <dd className="font-semibold tabular-nums">{won(value as number)}</dd>
                </div>
              ))}
            </dl>
            <div className="space-y-2">
              <h3 className={h3}>응답 분포</h3>
              {c.budget.buckets.map(([from, count]) => (
                <Bar key={from} label={`${(from / 10000).toLocaleString("ko-KR")}만 원대`} value={count} max={c.responseCount} />
              ))}
            </div>
          </Reveal>

          </>)}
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
        </>
      )}

      {/* 여행지 */}
      {!trip.destination_fixed && (!desk || recs.length > 0) && (
        <Reveal as="section" className={card} aria-labelledby="place-title">
          <h2 id="place-title" className={h2}>{desk ? "여행지 추천" : "여행지 투표"}</h2>
          {desk ? null : c.destinations.length === 0 ? (
            <p className={muted}>아직 후보가 없어요. 응답할 때 여행지를 제안할 수 있어요.</p>
          ) : (
            <div className="space-y-3">
              {c.destinations.map((d, i) => (
                <Bar
                  key={d.option.id}
                  label={d.option.name}
                  value={d.voters.length}
                  max={Math.max(c.responseCount, 1)}
                  highlight={i === 0 && d.voters.length > 0}
                  extra={d.voters.length ? d.voters.map(nameOf).join(", ") : undefined}
                />
              ))}
            </div>
          )}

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

      {isHost && !desk && (
        <BottomCTA note={waiting.length > 0 ? `미응답 ${waiting.length}명이 있어도 확정할 수 있어요` : undefined}>
          <button type="button" onClick={onConfirm} className={`${primaryButtonXl} w-full`}>
            이대로 확정하기
          </button>
        </BottomCTA>
      )}
    </div>
  );
}
