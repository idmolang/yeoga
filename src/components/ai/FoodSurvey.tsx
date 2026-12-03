"use client";

// 음식 조사(응답) → 맛집 추천 목록 (Figma 11:131 / 11:165)
// 예시 데이터. 실제 추천을 붙일 때는 FOODS·PLACES 대신 서버 값을 넘기면 된다.

import { useState } from "react";
import AiBadge, { AiNotice } from "@/components/ai/AiBadge";
import { chip, primaryButtonXl } from "@/components/styles";

const FOODS = ["흑돼지", "회·해산물", "고기국수", "해물라면", "갈치조림", "카페 디저트", "전복 요리", "아무거나 좋아요"];
const PLACES = [
  { id: "p1", name: "애월 흑돼지 구이집 (예시)", meta: "애월 · 1인 약 3만 원", why: "추천 이유: 흑돼지를 고른 친구 4명", like: 3, dislike: 0 },
  { id: "p2", name: "성산 해산물 식당 (예시)", meta: "성산 · 1인 약 2만 5천 원", why: "추천 이유: 회·해산물을 고른 친구 3명", like: 1, dislike: 1 },
  { id: "p3", name: "협재 바다 앞 카페 (예시)", meta: "협재 · 1인 약 1만 원", why: "추천 이유: 카페 디저트를 고른 친구 2명", like: 0, dislike: 2 },
];

export default function FoodSurvey({ destination = "제주" }: { destination?: string }) {
  const [picked, setPicked] = useState<Set<string>>(new Set(["흑돼지", "회·해산물"]));
  const [step, setStep] = useState<"survey" | "list">("survey");
  const [votes, setVotes] = useState<Record<string, "like" | "dislike" | undefined>>({});
  const toggle = (f: string) => setPicked((p) => { const n = new Set(p); if (n.has(f)) n.delete(f); else n.add(f); return n; });

  if (step === "survey")
    return (
      <section className="space-y-5">
        <div className="space-y-2">
          <h2 className="text-[26px] font-bold leading-[1.35] tracking-[-0.02em]">{destination}에서 뭐 먹고 싶어요?</h2>
          <p className="text-[15px] text-text-secondary">여러 개 골라도 돼요. 모이면 맛집을 추천해 드려요.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {FOODS.map((f) => (
            <label key={f} className={chip}>
              <input type="checkbox" className="sr-only" checked={picked.has(f)} onChange={() => toggle(f)} />
              {f}
            </label>
          ))}
        </div>
        <p className="text-sm font-semibold text-brand-text">못 먹는 음식이 있으면 알려 주세요</p>
        <div className="space-y-2 pt-4">
          <p className="text-center text-sm text-text-secondary">3명 응답 · 2명 남았어요</p>
          <button type="button" className={`${primaryButtonXl} w-full`} onClick={() => setStep("list")}>다 골랐어요</button>
        </div>
      </section>
    );

  return (
    <section className="space-y-4">
      <div className="space-y-2">
        <h2 className="text-[26px] font-bold leading-[1.35] tracking-[-0.02em]">이런 곳은 어때요?</h2>
        <p className="text-[15px] text-text-secondary">친구들이 고른 흑돼지·회·디저트를 기준으로 골랐어요.</p>
      </div>
      <AiNotice>AI 추천이에요. 영업시간과 가격은 가기 전에 꼭 확인해 주세요.</AiNotice>
      {PLACES.map((p) => {
        const v = votes[p.id];
        const likes = p.like + (v === "like" ? 1 : 0);
        const dislikes = p.dislike + (v === "dislike" ? 1 : 0);
        return (
          <article key={p.id} className="space-y-2 rounded-2xl border-[1.5px] border-dashed border-brand-500 bg-surface px-5 py-4">
            <div className="flex items-center gap-2">
              <h3 className="min-w-0 flex-1 text-lg font-semibold leading-snug">{p.name}</h3>
              <AiBadge />
            </div>
            <p className="text-sm text-text-secondary">{p.meta}</p>
            <p className="text-sm">{p.why}</p>
            <div className="flex gap-2 pt-1">
              {(["like", "dislike"] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={v === k}
                  onClick={() => setVotes((s) => ({ ...s, [p.id]: s[p.id] === k ? undefined : k }))}
                  className={`flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-semibold ${v === k ? "border-brand-500 bg-brand-50 text-brand-text" : "border-line bg-surface text-text-secondary"}`}
                >
                  <span aria-hidden>{k === "like" ? "👍" : "👎"}</span>
                  {k === "like" ? likes : dislikes}
                </button>
              ))}
            </div>
          </article>
        );
      })}
      <div className="space-y-2 pt-2">
        <p className="text-center text-sm text-text-secondary">좋아요 2개 이상인 곳만 들어가요</p>
        <button type="button" className={`${primaryButtonXl} w-full`}>좋아요 많은 곳 일정에 넣기</button>
        <button type="button" className="w-full text-center text-sm text-text-secondary underline" onClick={() => setStep("survey")}>음식 다시 고르기</button>
      </div>
    </section>
  );
}
