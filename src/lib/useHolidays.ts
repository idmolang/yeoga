"use client";

// 공휴일 이름 맵("YYYY-MM-DD" → 이름). 연도별로 한 번만 요청하고, 실패하면 조용히 빈 맵.

import { useEffect, useState } from "react";

const cache = new Map<number, Promise<Record<string, string>>>();

function load(year: number) {
  let p = cache.get(year);
  if (!p) {
    p = fetch(`/api/holidays?year=${year}`)
      .then((r) => r.json())
      .then((j: { holidays?: { date: string; name: string }[] }) => Object.fromEntries((j.holidays ?? []).map((h) => [h.date, h.name])))
      .catch(() => ({}));
    cache.set(year, p);
  }
  return p;
}

export function useHolidays(dates: string[]): Record<string, string> {
  const [map, setMap] = useState<Record<string, string>>({});
  const years = [...new Set(dates.map((d) => Number(d.slice(0, 4))))].sort().join(",");
  useEffect(() => {
    let alive = true;
    Promise.all(years.split(",").filter(Boolean).map((y) => load(Number(y)))).then((list) => {
      if (alive) setMap(Object.assign({}, ...list));
    });
    return () => {
      alive = false;
    };
  }, [years]);
  return map;
}

/** 요일(0=일..6=토)과 공휴일 여부로 숫자 색 클래스 */
export const dayColor = (dow: number, holiday: boolean) =>
  holiday || dow === 0 ? "text-red-500" : dow === 6 ? "text-blue-500" : "";
