// 메인 "지금 챙길 것": 내 여행들을 세 묶음으로 나눈다 (Figma 메모 62:3536 기준, DB 는 그대로 읽기만 한다)
// - 응답을 기다리는 여행: 확정 전 + 응답을 받는 중 + 아직 응답 안 한 참여자가 있음 (내 응답이 없으면 맨 위)
// - 확정을 기다리는 여행: 내가 방장 + 확정 전 + 응답이 마감됐거나 모두 응답함
// - 다가오는 여행: 확정됐고 출발일이 오늘 이후, 가까운 순

import type { SupabaseClient } from "@supabase/supabase-js";
import { coordinate } from "@/lib/coordinate";
import { diffDays, todayISO } from "@/lib/date";
import { loadRoom, type TripListItem } from "@/lib/db";
import { responsesOpen } from "@/lib/stage";
import type { RoomData } from "@/types/db";

export interface AttentionItem {
  trip: TripListItem;
  data: RoomData;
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

export function classify(trips: TripListItem[], rooms: Map<string, RoomData>, me: string): Attention {
  const result: Attention = { responding: [], confirming: [], upcoming: [] };
  for (const trip of trips) {
    const data = rooms.get(trip.id);
    if (!data) continue;
    const members = data.members;
    const responders = new Set(data.responses.map((r) => r.user_id));
    const waitingMembers = members.filter((m) => !responders.has(m.user_id));
    const item: AttentionItem = {
      trip,
      data,
      waiting: waitingMembers.filter((m) => m.user_id !== me).map((m) => m.display_name),
      iNeedToRespond: waitingMembers.some((m) => m.user_id === me),
      responded: members.length - waitingMembers.length,
      total: members.length,
      period: null,
      todosDone: data.todos.filter((t) => t.done).length,
      todosTotal: data.todos.length,
    };

    if (trip.status === "confirmed") {
      if (trip.start_date && diffDays(todayISO(), trip.start_date) >= 0) result.upcoming.push(item);
      continue;
    }
    const open = responsesOpen(trip);
    if (trip.host_id === me && (!open || waitingMembers.length === 0)) {
      const p = coordinate(data).periods[0];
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

export async function loadAttention(supabase: SupabaseClient, trips: TripListItem[], me: string): Promise<Attention> {
  const settled = await Promise.all(trips.map((t) => loadRoom(supabase, t.id).then((d) => [t.id, d] as const).catch(() => null)));
  const rooms = new Map(settled.filter((x): x is readonly [string, RoomData] => x !== null));
  return classify(trips, rooms, me);
}
