// 공휴일 목록(한국천문연구원 특일 정보). 연도별로 서버에서 캐시한다.
// 실패하면 빈 목록(200)을 주고 캐시하지 않는다 — 달력은 주말 색만 나온다.

import { NextResponse, type NextRequest } from "next/server";

const BASE = "https://apis.data.go.kr/B090041/openapi/service/SpcdeInfoService/getRestDeInfo";

type Item = { locdate: number; dateName: string; isHoliday: string };

async function fetchMonth(year: number, month: number, key: string): Promise<Item[]> {
  const url = `${BASE}?solYear=${year}&solMonth=${String(month).padStart(2, "0")}&numOfRows=50&_type=json&ServiceKey=${encodeURIComponent(key)}`;
  const res = await fetch(url, { next: { revalidate: 604800 } });
  if (!res.ok) throw new Error("kasi");
  const json = await res.json();
  if (json?.response?.header?.resultCode !== "00") throw new Error("kasi");
  const raw = json.response.body?.items?.item;
  if (!raw) return [];
  return Array.isArray(raw) ? raw : [raw];
}

export async function GET(req: NextRequest) {
  const year = Number(req.nextUrl.searchParams.get("year"));
  const key = process.env.KASI_SERVICE_KEY;
  const fail = () => NextResponse.json({ year, holidays: [], source: "fallback" });
  if (!Number.isInteger(year) || year < 2000 || year > 2100 || !key) return fail();
  try {
    const months = await Promise.all(Array.from({ length: 12 }, (_, i) => fetchMonth(year, i + 1, key)));
    const holidays = months
      .flat()
      .filter((i) => i.isHoliday === "Y")
      .map((i) => {
        const s = String(i.locdate);
        return { date: `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`, name: i.dateName };
      })
      .sort((a, b) => a.date.localeCompare(b.date));
    return NextResponse.json(
      { year, holidays, source: "kasi" },
      { headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" } },
    );
  } catch {
    return fail();
  }
}
