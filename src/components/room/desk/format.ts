// 방 화면 PC 레이아웃에서 쓰는 표시용 함수

import type { Coordination } from "@/lib/coordinate";

/** 예산 구간 (Figma "예산 구간 분포"): 1인 기준 */
export const BUCKETS = [
  { label: "10만 원 이하", value: "10만 원 이하", min: 0, max: 100000 },
  { label: "10~20만", value: "10~20만 원", min: 100000, max: 200000 },
  { label: "20~30만", value: "20~30만 원", min: 200000, max: 300000 },
  { label: "30~50만", value: "30~50만 원", min: 300000, max: 500000 },
  { label: "50~100만", value: "50~100만 원", min: 500000, max: 1000000 },
  { label: "100만 원 이상", value: "100만 원 이상", min: 1000000, max: Infinity },
] as const;

/** 응답한 사람들의 예산을 구간별로 센다. 10만 원 이하는 10만 원 포함, 나머지는 위 구간에 포함 */
export function bucketCounts(budgets: number[]) {
  return BUCKETS.map((b, i) => ({
    ...b,
    count: budgets.filter((v) => (i === 0 ? v <= b.max : i === BUCKETS.length - 1 ? v >= b.min : i === BUCKETS.length - 2 ? v > b.min && v < b.max : v > b.min && v <= b.max)).length,
  }));
}

/** 12만 3천 원 같은 한글 금액 (1천 원 단위까지) */
export function wonKo(n: number) {
  const r = Math.round(n / 1000) * 1000;
  const man = Math.floor(r / 10000);
  const cheon = Math.floor((r % 10000) / 1000);
  if (man === 0 && cheon === 0) return "0원";
  return `${man ? `${man}만 ` : ""}${cheon ? `${cheon}천 ` : ""}원`.replace(" 원", " 원").trim();
}

export const manWon = (n: number) => `${Math.round(n / 10000).toLocaleString("ko-KR")}만 원`;

/** 모두 되는 날 문구 (가장 앞선 추천 기간) */
export function bestPeriod(c: Coordination) {
  return c.periods[0] ?? null;
}
