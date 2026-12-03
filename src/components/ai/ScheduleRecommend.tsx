"use client";

// AI 일정 추천 (Figma 11:13 만드는 중 / 11:33 추천 보기 / 11:108 오류)
// 지금은 예시 데이터로 화면을 보여준다. 실제 AI 호출을 붙일 때는 load() 안만 바꾸면 된다.

import { useState } from "react";
import AiBadge, { AiNotice, DotLoader } from "@/components/ai/AiBadge";
import { primaryButtonXl, secondaryButton } from "@/components/styles";

type Item = { id: string; time: string; title: string; meta: string; status: "accepted" | "suggested" };
type Day = { label: string; items: Item[] };

const SAMPLE: Day[] = [
  {
    label: "1일차 · 12월 19일(금)",
    items: [
      { id: "a1", time: "09:00 – 10:10", title: "김포 → 제주 비행기", meta: "1인 약 7만 원", status: "accepted" },
      { id: "a2", time: "11:00 – 12:00", title: "렌터카 받고 애월로 이동", meta: "차로 40분 · 1인 약 2만 원", status: "suggested" },
      { id: "a3", time: "12:30", title: "점심 · 애월 해안가 식당", meta: "1인 약 1만 5천 원", status: "suggested" },
    ],
  },
  {
    label: "2일차 · 12월 20일(토)",
    items: [{ id: "b1", time: "09:30 – 13:00", title: "성산항에서 우도 배 타기", meta: "배 + 전기 자전거 · 1인 약 3만 원", status: "suggested" }],
  },
];

type Phase = "idle" | "loading" | "ready" | "error";

export default function ScheduleRecommend() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [accepted, setAccepted] = useState<Set<string>>(new Set(["a1"]));

  const load = () => {
    setPhase("loading");
    setTimeout(() => setPhase("ready"), 1400); // 예시: 실제 AI 호출로 교체
  };
  const accept = (id: string) => setAccepted((p) => new Set(p).add(id));
  const acceptAll = () => setAccepted(new Set(SAMPLE.flatMap((d) => d.items.map((i) => i.id))));

  if (phase === "idle")
    return (
      <section className="space-y-4">
        <h2 className="text-[26px] font-bold leading-[1.35] tracking-[-0.02em]">일정 추천</h2>
        <p className="text-[15px] text-text-secondary">확정된 날짜·여행지·예산과 친구들이 고른 여행 스타일로 일정 초안을 만들어요.</p>
        <button type="button" className={`${primaryButtonXl} w-full`} onClick={load}>일정 초안 만들기</button>
      </section>
    );

  if (phase === "loading")
    return (
      <section className="flex min-h-[50svh] flex-col items-center justify-center gap-4 text-center">
        <AiBadge />
        <p className="text-lg font-semibold">일정 초안을 만들고 있어요</p>
        <p className="text-[15px] leading-[1.55] text-text-secondary">
          확정된 날짜·여행지·예산과
          <br />
          친구들이 고른 여행 스타일을 참고해요.
        </p>
        <DotLoader />
      </section>
    );

  if (phase === "error")
    return (
      <section className="space-y-5">
        <h2 className="text-[26px] font-bold leading-[1.35] tracking-[-0.02em]">일정 추천</h2>
        <div className="space-y-3 rounded-2xl border border-(--error) bg-surface p-4">
          <p className="flex gap-2 text-[15px] leading-[1.55] text-(--error)">
            <span aria-hidden>⚠</span>추천을 만들지 못했어요. 잠시 뒤 다시 시도하거나 직접 일정을 짜 주세요.
          </p>
          <button type="button" className={`${secondaryButton} min-h-11 w-full`} onClick={load}>다시 시도</button>
        </div>
      </section>
    );

  return (
    <section className="space-y-4">
      <div className="space-y-2">
        <h2 className="text-[26px] font-bold leading-[1.35] tracking-[-0.02em]">이런 일정은 어때요?</h2>
        <p className="text-[15px] text-text-secondary">친구들이 받아들인 것만 일정에 들어가요.</p>
      </div>
      <AiNotice>AI가 만든 추천이에요. 시간과 가격은 실제와 다를 수 있어요.</AiNotice>
      {SAMPLE.map((day) => (
        <div key={day.label} className="space-y-3">
          <p className="text-[15px] font-semibold">{day.label}</p>
          {day.items.map((it) => {
            const done = accepted.has(it.id);
            return (
              <article key={it.id} className={`space-y-2 rounded-2xl bg-surface px-5 py-4 ${done ? "border border-line" : "border-[1.5px] border-dashed border-brand-500"}`}>
                <div className="flex items-center gap-2">
                  <p className="flex-1 text-sm font-semibold text-brand-text">{it.time}</p>
                  {done ? <span className="rounded-lg bg-brand-50 px-2 py-1 text-sm font-semibold text-brand-text">받아들임</span> : <AiBadge />}
                </div>
                <p className="text-[15px] font-semibold">{it.title}</p>
                <p className="text-sm text-text-secondary">{it.meta}</p>
                {!done && (
                  <div className="flex gap-2 pt-1">
                    <button type="button" className={`${secondaryButton} h-9 flex-1`} onClick={() => accept(it.id)}>받아들이기</button>
                    <button type="button" className={`${secondaryButton} h-9 flex-1`}>고치기</button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      ))}
      <div className="space-y-2 pt-2">
        <p className="text-center text-sm text-text-secondary">받아들여도 나중에 고칠 수 있어요</p>
        <button type="button" className={`${primaryButtonXl} w-full`} onClick={acceptAll}>추천 전부 받아들이기</button>
        <button type="button" className="w-full text-center text-sm text-text-secondary underline" onClick={() => setPhase("error")}>오류 화면 보기(예시)</button>
      </div>
    </section>
  );
}
