"use client";

// 여행방: 데이터를 불러와 Context 로 내려주고, 단계(모으기·조율 / 준비)에 맞는 화면을 보여준다

import { useCallback, useMemo, useState } from "react";
import DeskRoom from "@/components/room/desk/DeskRoom";
import InvitePanel from "@/components/room/InvitePanel";
import { RoomContext, type Room } from "@/components/room/RoomContext";
import StateNotice from "@/components/shell/StateNotice";
import { btnPrimary, LinkButton } from "@/components/shell/ui";
import { errorMessage } from "@/lib/db";
import type { RoomData } from "@/types/db";
import { useRoom } from "./useRoom";

export default function TripRoom({ tripId, me, created, initial = null }: { tripId: string; me: string; created: boolean; initial?: RoomData | null }) {
  const { supabase, data, error, refresh } = useRoom(tripId, initial);
  const [actionError, setActionError] = useState("");
  const [showInvite, setShowInvite] = useState(created);

  const run = useCallback(
    async (action: () => Promise<unknown>) => {
      try {
        await action();
        setActionError("");
        await refresh();
        return true;
      } catch (e) {
        setActionError(errorMessage(e));
        return false;
      }
    },
    [refresh],
  );

  const room = useMemo<Room | null>(() => {
    if (!data) return null;
    const names = new Map([...data.members, ...data.withdrawn].map((m) => [m.user_id, m.display_name]));
    return {
      data,
      supabase,
      me,
      isHost: data.trip.host_id === me,
      run,
      refresh,
      nameOf: (id) => (id ? (names.get(id) ?? "나간 사람") : "-"),
      going: data.trip.status === "confirmed" ? data.members.filter((m) => m.going) : data.members,
    };
  }, [data, supabase, me, run, refresh]);

  if (!room) {
    return error ? (
      <StateNotice icon="clock" title="여행방을 불러오지 못했어요" desc="인터넷 연결을 확인하고 다시 시도해 주세요.">
        <button type="button" className={`${btnPrimary} w-36`} onClick={refresh}>다시 시도</button>
        <LinkButton href="/" variant="secondary" className="w-36">내 여행으로</LinkButton>
      </StateNotice>
    ) : (
      <StateNotice loading title="여행방을 불러오는 중이에요" />
    );
  }

  const { trip } = room.data;

  return (
    <RoomContext.Provider value={room}>
      <DeskRoom
        actionError={actionError || error}
        onInvite={() => setShowInvite(true)}
        inviteSlot={showInvite && <InvitePanel trip={trip} onClose={() => setShowInvite(false)} />}
      />
    </RoomContext.Provider>
  );
}
