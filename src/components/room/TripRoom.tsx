"use client";

// 여행방: 데이터를 불러와 Context 로 내려주고, 단계(모으기·조율 / 준비)에 맞는 화면을 보여준다

import { useCallback, useMemo, useState } from "react";
import Icon from "@/components/Icon";
import PrepView from "@/components/prep/PrepView";
import CoordinationView from "@/components/room/CoordinationView";
import DeskRoom from "@/components/room/desk/DeskRoom";
import { useDesktop } from "@/components/room/desk/useDesktop";
import InvitePanel from "@/components/room/InvitePanel";
import MembersCard from "@/components/room/MembersCard";
import { RoomContext, type Room } from "@/components/room/RoomContext";
import TripHeader from "@/components/room/TripHeader";
import StateNotice from "@/components/shell/StateNotice";
import { btnPrimary, LinkButton } from "@/components/shell/ui";
import { ghostButton, muted, secondaryButton } from "@/components/styles";
import { coordinate } from "@/lib/coordinate";
import { errorMessage } from "@/lib/db";
import { exportRoomToExcel } from "@/lib/excel";
import { stageOf } from "@/lib/stage";
import { useRoom } from "./useRoom";

const won = (n: number) => `${Math.round(n / 10000).toLocaleString("ko-KR")}만 원`;

export default function TripRoom({ tripId, me, created }: { tripId: string; me: string; created: boolean }) {
  const { supabase, data, error, live, refresh } = useRoom(tripId);
  const [actionError, setActionError] = useState("");
  const [showInvite, setShowInvite] = useState(created);
  const desktop = useDesktop();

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

  const { trip, responses } = room.data;
  const recommended = trip.status === "confirmed" ? 0 : coordinate(room.data).budget.recommended;
  const stage = stageOf(trip, responses.length);
  const people = trip.status === "confirmed" ? `${room.going.length}명` : `${room.data.members.length}명 참여`;
  const budget = trip.budget_per_person ? won(trip.budget_per_person) : recommended ? `추천 ${won(recommended)}` : "조율 중";

  if (desktop) {
    return (
      <RoomContext.Provider value={room}>
        <DeskRoom
          stage={stage}
          actionError={actionError || error}
          onInvite={() => setShowInvite(true)}
          inviteSlot={showInvite && <InvitePanel trip={trip} onClose={() => setShowInvite(false)} />}
        />
      </RoomContext.Provider>
    );
  }

  return (
    <RoomContext.Provider value={room}>
      <div className="space-y-6">
        {(actionError || error) && (
          <p role="alert" className="rounded-2xl border border-(--error) bg-surface px-4 py-3 text-[15px] leading-[1.55] text-(--error)">
            {actionError || error}
          </p>
        )}

        <TripHeader trip={trip} stage={stage} people={people} budget={budget} />

        <div className="room-toolbar">
          <button type="button" className={secondaryButton} onClick={() => setShowInvite(v => !v)} aria-expanded={showInvite}><Icon name="link" className="size-4" />친구 초대</button>
          <span className={muted}>{live ? "● 실시간으로 함께 보는 중" : "새로고침으로 최신 내용 확인"}</span>
        </div>
        {showInvite && <InvitePanel trip={trip} onClose={() => setShowInvite(false)} />}

        {trip.status === "confirmed" ? <PrepView /> : <CoordinationView />}

        <details className="room-options">
          <summary>참여자 · 여행방 관리</summary>
          <div className="space-y-5"><MembersCard /><div className="flex flex-wrap gap-2">
            <button type="button" className={secondaryButton} onClick={() => exportRoomToExcel(room.data).catch(() => setActionError("엑셀 파일을 만들지 못했어요."))}>엑셀로 다운로드</button>
            <button type="button" className={ghostButton} onClick={refresh}>새로고침</button>
          </div></div>
        </details>
      </div>
    </RoomContext.Provider>
  );
}
