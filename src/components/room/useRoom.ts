"use client";

// 여행방 데이터 불러오기 + 다른 참여자의 변경을 Realtime 으로 받아 다시 불러오기 (N-03)
// 실시간 연결이 안 되는 환경을 위해 창으로 돌아올 때와 "새로고침" 버튼으로도 다시 불러온다.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { errorMessage, loadRoom } from "@/lib/db";
import { createClient } from "@/lib/supabase/client";
import type { RoomData } from "@/types/db";

const TABLES = [
  "members",
  "responses",
  "destination_options",
  "destination_votes",
  "todos",
  "schedule_slots",
  "slot_comments",
  "slot_likes",
  "expenses",
  "settlements",
  "packing_items",
];

/** initial: 서버가 미리 받아 둔 방 데이터 (있으면 바로 그리고, 브라우저에서 처음 불러오기를 건너뛴다) */
export function useRoom(tripId: string, initial: RoomData | null = null) {
  const supabase = useMemo(() => createClient(), []);
  const [data, setData] = useState<RoomData | null>(initial);
  const [error, setError] = useState("");
  const [live, setLive] = useState(false);
  const dataRef = useRef<RoomData | null>(initial);
  const hasInitial = useRef(initial !== null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const refresh = useCallback(async () => {
    try {
      const next = await loadRoom(supabase, tripId);
      dataRef.current = next;
      setData(next);
      setError("");
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [supabase, tripId]);

  // 변경이 한꺼번에 여러 개 와도 한 번만 다시 불러오게 잠깐 모았다가 실행
  const scheduleRefresh = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(refresh, 300);
  }, [refresh]);

  useEffect(() => {
    // 처음 불러오기 (구독 콜백처럼 비동기로 상태를 바꾼다). 서버 데이터가 있으면 건너뛴다
    const first = hasInitial.current ? null : setTimeout(refresh, 0);

    const channel = supabase.channel(`trip-${tripId}`);
    channel.on("postgres_changes", { event: "*", schema: "public", table: "trips", filter: `id=eq.${tripId}` }, scheduleRefresh);
    for (const table of TABLES) {
      channel.on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table, filter: `trip_id=eq.${tripId}` },
        scheduleRefresh,
      );
      channel.on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table, filter: `trip_id=eq.${tripId}` },
        scheduleRefresh,
      );
      // 삭제 이벤트는 필터를 쓸 수 없어서 (Supabase 제약) 모두 받고, 우리 방 데이터일 때만 다시 불러온다
      channel.on("postgres_changes", { event: "DELETE", schema: "public", table }, (payload) => {
        const old = payload.old as Record<string, unknown>;
        const room = dataRef.current;
        if (!room) return;
        if (old.trip_id === tripId) return scheduleRefresh();
        const id = old.id ?? old.slot_id ?? old.option_id;
        const ids = new Set<unknown>([
          ...room.todos, ...room.slots, ...room.comments, ...room.expenses, ...room.settlements,
          ...room.packing, ...room.options,
        ].map((r) => r.id));
        if (ids.has(id) || old.user_id !== undefined) scheduleRefresh();
      });
    }
    channel.subscribe((status) => {
      setLive(status === "SUBSCRIBED");
      // 서버에서 읽은 뒤 구독이 시작되기 전까지 바뀐 내용을 놓치지 않도록, 연결되면 한 번 조용히 다시 읽는다 (화면은 이미 보이는 상태)
      if (status === "SUBSCRIBED" && hasInitial.current) {
        hasInitial.current = false;
        scheduleRefresh();
      }
    });

    const onFocus = () => scheduleRefresh();
    window.addEventListener("focus", onFocus);

    return () => {
      if (first) clearTimeout(first);
      if (timer.current) clearTimeout(timer.current);
      window.removeEventListener("focus", onFocus);
      supabase.removeChannel(channel);
    };
  }, [supabase, tripId, refresh, scheduleRefresh]);

  return { supabase, data, error, live, refresh };
}
