"use client";

// 방 화면 PC 레이아웃(1024px 이상): 가운데 작업 영역 + 오른쪽 관리 패널.
// 왼쪽 메뉴바·경로 헤더는 로그인 후 공통 틀(AppShell)이 그린다.
// Figma "여가 · 랜딩 / 방장 화면" 기준. 데이터·저장 동작은 모바일 화면과 같은 RoomContext 를 쓴다.

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import BudgetTab from "@/components/prep/BudgetTab";
import BookingLinks from "@/components/prep/BookingLinks";
import PackingTab from "@/components/prep/PackingTab";
import ScheduleTab from "@/components/prep/ScheduleTab";
import SettleTab from "@/components/prep/SettleTab";
import TodoTab from "@/components/prep/TodoTab";
import ConfirmForm from "@/components/room/ConfirmForm";
import DeskDashboard from "@/components/room/desk/DeskDashboard";
import DeskMembers from "@/components/room/desk/DeskMembers";
import ManagePanel from "@/components/room/desk/ManagePanel";
import { openAdd, PageTitle } from "@/components/room/desk/ui";
import ResponseForm from "@/components/room/ResponseForm";
import { useRoomContext } from "@/components/room/RoomContext";
import { coordinate } from "@/lib/coordinate";
import { diffDays, todayISO } from "@/lib/date";
import ShellPanel from "@/components/shell/Panel";
import SetHeader from "@/components/shell/SetHeader";
import { useShell } from "@/components/shell/ShellContext";
import type { Stage } from "@/lib/stage";

export type View = "dashboard" | "members" | "respond" | "confirm" | "todo" | "schedule" | "budget" | "packing" | "settle" | "booking";

const PREP_VIEWS: View[] = ["todo", "schedule", "budget", "packing", "settle", "booking"];

const VIEW_LABEL: Record<View, string> = {
  dashboard: "조율 현황",
  members: "응답 현황",
  respond: "내 응답",
  confirm: "확정하기",
  todo: "할 일",
  schedule: "일정",
  budget: "예산",
  packing: "준비물",
  settle: "정산",
  booking: "예약 바로가기",
};

/** 경로 헤더 오른쪽 표시: 출발까지 D-day */
function ddayChip(trip: { status: string; start_date: string | null }) {
  if (trip.status === "confirmed" && trip.start_date) {
    const n = diffDays(todayISO(), trip.start_date);
    return { chip: n > 0 ? `출발까지 D-${n}` : n === 0 ? "오늘 출발" : "여행 중·다녀옴", soon: true };
  }
  return { chip: "출발일 미정", soon: false };
}

export default function DeskRoom({ actionError, onInvite, inviteSlot }: { stage?: Stage; actionError: string; onInvite: () => void; inviteSlot: React.ReactNode }) {
  const room = useRoomContext();
  const { data, isHost } = room;
  const { trip } = data;
  const confirmed = trip.status === "confirmed";
  const c = useMemo(() => coordinate(data), [data]);
  const wantConfirm = useSearchParams().get("view") === "confirm" && isHost && !confirmed;
  const [picked, setView] = useState<View>(wantConfirm ? "confirm" : "dashboard");
  // 확정 전에는 준비 화면, 확정 후에는 조율 확정 화면을 열 수 없다
  const isPrep = PREP_VIEWS.includes(picked);
  const view: View = isPrep && !confirmed ? "dashboard" : (picked === "confirm" || picked === "respond") && confirmed ? "todo" : picked;

  const showPanel = confirmed || isHost;

  // 공통 틀(왼쪽 메뉴바)에 이 방의 메뉴를 알려 준다
  const { setTripNav, refreshTrips } = useShell();
  useEffect(() => {
    setTripNav({ code: trip.invite_code, confirmed, view, setView: (v) => setView(v as View) });
    return () => setTripNav(null);
  }, [setTripNav, trip.invite_code, confirmed, view]);
  // 확정 등으로 단계가 바뀌면 메뉴바 목록의 단계 배지도 새로 읽는다
  useEffect(() => { refreshTrips(); }, [refreshTrips, trip.status, trip.start_date, data.responses.length]);

  const { chip, soon } = ddayChip(trip);
  const goView = (v: View) => { setView(v); if (v === "schedule") setTimeout(() => openAdd("add-times"), 120); };

  return (
    <div className="min-w-0 space-y-6">
      <SetHeader crumbs={[trip.name, VIEW_LABEL[view]]} chip={chip} chipSoon={soon} />
      {actionError && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{actionError}</p>
      )}
      {inviteSlot}
      {view === "dashboard" && <DeskDashboard c={c} onRespond={() => setView("respond")} />}
      {view === "members" && <DeskMembers c={c} />}
      {view === "respond" && (
        <>
          <PageTitle title="내 응답" sub="날짜·예산·스타일을 알려 주세요." />
          <ResponseForm onDone={() => setView("dashboard")} />
        </>
      )}
      {view === "confirm" && isHost && (
        <>
          <PageTitle title="확정하기" sub="응답을 바탕으로 날짜·여행지·예산을 확정해요." />
          <ConfirmForm c={c} />
        </>
      )}
      {view === "todo" && <TodoTab desk />}
      {view === "schedule" && <ScheduleTab desk />}
      {view === "budget" && <BudgetTab desk />}
      {view === "packing" && <PackingTab desk />}
      {view === "settle" && (
        <SettleTab
          desk
          onAddExpense={() => {
            setView("budget");
            setTimeout(() => openAdd("add-budget"), 120);
          }}
        />
      )}
      {view === "booking" && <BookingLinks desk />}
      {showPanel && (
        <ShellPanel>
          <ManagePanel c={c} view={view} setView={goView} onInvite={onInvite} />
        </ShellPanel>
      )}
    </div>
  );
}
