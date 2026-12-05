// 메인 "지금 챙길 것": 내 여행들을 세 묶음으로 나눈다 (Figma 메모 62:3536 기준, DB 는 그대로 읽기만 한다)
// - 응답을 기다리는 여행: 확정 전 + 응답을 받는 중 + 아직 응답 안 한 참여자가 있음 (내 응답이 없으면 맨 위)
// - 확정을 기다리는 여행: 내가 방장 + 확정 전 + 응답이 마감됐거나 모두 응답함
// - 다가오는 여행: 확정됐고 출발일이 오늘 이후, 가까운 순

import type { SupabaseClient } from "@supabase/supabase-js";
import { commonPeriods } from "@/lib/coordinate";
import { diffDays, todayISO } from "@/lib/date";
import { loadRoom, type TripListItem } from "@/lib/db";
import { responsesOpen } from "@/lib/stage";

/** 메인 화면에 필요한 방 하나의 요약 (DB 함수 my_attention 한 행) */
export interface TripDigest {
  /** 지금 참여 중인 사람 (탈퇴 제외) */
  members: { user_id: string; display_name: string }[];
  responses: { user_id: string; available_dates: string[] }[];
  todosDone: number;
  todosTotal: number;
}

export interface AttentionItem {
  trip: TripListItem;
  /** 받은 응답 수 */
  responseCount: number;
  /** 아직 응답하지 않은 참여자 이름 */
  waiting: string[];
  iNeedToRespond: boolean;
  responded: number;
  total: number;
  /** 전원 가능한 첫 기간 */
  period: { start: string; end: string } | null;
  todosDone: number;
  todosTotal: number;
}

export interface Attention {
  responding: AttentionItem[];
  confirming: AttentionItem[];
  upcoming: AttentionItem[];
}

export function classify(trips: TripListItem[], digests: Map<string, TripDigest>, me: string): Attention {
  const result: Attention = { responding: [], confirming: [], upcoming: [] };
  for (const trip of trips) {
    const data = digests.get(trip.id);
    if (!data) continue;
    const members = data.members;
    const responders = new Set(data.responses.map((r) => r.user_id));
    const waitingMembers = members.filter((m) => !responders.has(m.user_id));
    const item: AttentionItem = {
      trip,
      responseCount: data.responses.length,
      waiting: waitingMembers.filter((m) => m.user_id !== me).map((m) => m.display_name),
      iNeedToRespond: waitingMembers.some((m) => m.user_id === me),
      responded: members.length - waitingMembers.length,
      total: members.length,
      period: null,
      todosDone: data.todosDone,
      todosTotal: data.todosTotal,
    };

    if (trip.status === "confirmed") {
      if (trip.start_date && diffDays(todayISO(), trip.start_date) >= 0) result.upcoming.push(item);
      continue;
    }
    const open = responsesOpen(trip);
    if (trip.host_id === me && (!open || waitingMembers.length === 0)) {
      const p = commonPeriods(trip, data.responses)[0];
      item.period = p ? { start: p.start, end: p.end } : null;
      result.confirming.push(item);
    } else if (open && waitingMembers.length > 0) {
      result.responding.push(item);
    }
  }
  result.responding.sort((a, b) => Number(b.iNeedToRespond) - Number(a.iNeedToRespond));
  result.upcoming.sort((a, b) => (a.trip.start_date ?? "").localeCompare(b.trip.start_date ?? ""));
  return result;
}

interface DigestRow {
  trip_id: string;
  members: TripDigest["members"] | null;
  responses: TripDigest["responses"] | null;
  todos_done: number;
  todos_total: number;
}

/**
 * 내가 참여한 방들의 요약을 DB 함수 하나로 받는다 (supabase/batch_a.sql).
 * 함수가 아직 없거나 실패하면 null → loadAttention 이 예전 방식(방마다 전체 조회)으로 대신한다.
 */
export async function loadDigests(supabase: SupabaseClient): Promise<Map<string, TripDigest> | null> {
  const { data, error } = await supabase.rpc("my_attention");
  if (error || !Array.isArray(data)) return null;
  return new Map(
    (data as DigestRow[]).map((r) => [
      r.trip_id,
      { members: r.members ?? [], responses: r.responses ?? [], todosDone: r.todos_done, todosTotal: r.todos_total },
    ]),
  );
}

/** 예전 방식: 방마다 12개 테이블을 모두 읽어 요약을 만든다 (DB 함수가 없을 때만) */
async function loadDigestsSlow(supabase: SupabaseClient, trips: TripListItem[]) {
  const settled = await Promise.all(
    trips.map((t) =>
      loadRoom(supabase, t.id)
        .then((d): [string, TripDigest] => [t.id, { members: d.members, responses: d.responses, todosDone: d.todos.filter((x) => x.done).length, todosTotal: d.todos.length }])
        .catch(() => null),
    ),
  );
  return new Map(settled.filter((x): x is [string, TripDigest] => x !== null));
}

/** digests 는 목록과 동시에 미리 받아 둔 요약 (null 이면 예전 방식으로 받는다) */
export async function loadAttention(
  supabase: SupabaseClient,
  trips: TripListItem[],
  me: string,
  digests: Map<string, TripDigest> | null,
): Promise<Attention> {
  return classify(trips, digests ?? (await loadDigestsSlow(supabase, trips)), me);
}
