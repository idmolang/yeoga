"use client";

// 방 화면 PC 레이아웃(1024px 이상): 왼쪽 메뉴바 + 상단 헤더 + 가운데 작업 영역 + 오른쪽 관리 패널
// Figma "여가 · 랜딩 / 방장 화면" 기준. 데이터·저장 동작은 모바일 화면과 같은 RoomContext 를 쓴다.

import Link from "next/link";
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
import Icon, { type IconName } from "@/components/room/desk/Icons";
import ManagePanel from "@/components/room/desk/ManagePanel";
import { PageTitle } from "@/components/room/desk/ui";
import ResponseForm from "@/components/room/ResponseForm";
import { useRoomContext } from "@/components/room/RoomContext";
import { coordinate } from "@/lib/coordinate";
import { diffDays, todayISO } from "@/lib/date";
import { listMyTrips, type TripListItem } from "@/lib/db";
import { summarizeBudget } from "@/lib/budget";
import { STAGES, type Stage } from "@/lib/stage";

export type View = "dashboard" | "members" | "respond" | "confirm" | "todo" | "schedule" | "budget" | "packing" | "settle" | "booking";

const PREP: { id: View; label: string; icon: IconName }[] = [
  { id: "todo", label: "할 일", icon: "list" },
  { id: "schedule", label: "일정", icon: "calendar" },
  { id: "budget", label: "예산", icon: "wallet" },
  { id: "packing", label: "준비물", icon: "bag" },
  { id: "settle", label: "정산", icon: "won" },
  { id: "booking", label: "예약 바로가기", icon: "link" },
];

function MenuItem({ icon, label, active, disabled, onClick, href }: { icon: IconName; label: string; active?: boolean; disabled?: boolean; onClick?: () => void; href?: string }) {
  const cls = `flex h-10 w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm transition-colors ${
    active ? "bg-(--f-brand-50) font-medium text-(--f-brand)" : "text-(--f-sub) hover:bg-(--f-gray)"
  } ${disabled ? "pointer-events-none opacity-40" : ""}`;
  const inner = (
    <>
      <Icon name={icon} />
      <span className="min-w-0 flex-1 truncate">{label}</span>
    </>
  );
  return href ? (
    <Link href={href} className={cls} aria-current={active ? "page" : undefined}>{inner}</Link>
  ) : (
    <button type="button" className={cls} onClick={onClick} disabled={disabled} aria-current={active ? "page" : undefined}>{inner}</button>
  );
}

const sectionLabel = "px-3 pb-1.5 pt-4 text-xs font-medium text-(--f-mute)";

function Sidebar({ view, setView }: { view: View; setView: (v: View) => void }) {
  const { data, supabase } = useRoomContext();
  const { trip } = data;
  const confirmed = trip.status === "confirmed";
  const [trips, setTrips] = useState<TripListItem[]>([]);
  useEffect(() => {
    let alive = true;
    listMyTrips(supabase).then((t) => alive && setTrips(t)).catch(() => {});
    return () => { alive = false; };
  }, [supabase]);
  const list = trips.some((t) => t.id === trip.id) ? trips : [trip as TripListItem, ...trips];

  return (
    <aside className="flex w-[200px] shrink-0 flex-col gap-0.5 overflow-y-auto border-r border-(--f-line) bg-(--f-card) px-4 py-5 xl:w-[240px]" aria-label="여행 메뉴">
      <Link href="/" className="flex items-center gap-2.5 pb-3 pl-2">
        <span className="flex size-8 items-center justify-center rounded-[9px] bg-(--f-brand) text-white"><Icon name="plane" size={18} /></span>
        <span className="text-lg font-bold">여가</span>
      </Link>
      <p className={sectionLabel}>내 여행</p>
      {list.map((t) => (
        <MenuItem key={t.id} icon="pin" label={t.name} active={t.id === trip.id} href={`/t/${t.invite_code}`} />
      ))}
      <MenuItem icon="plus" label="새 여행 만들기" href="/new" />
      <div className="pb-1 pt-3"><div className="h-px bg-(--f-line)" /></div>
      <p className={sectionLabel.replace("pt-4", "pt-3")}>{trip.name}</p>
      <MenuItem icon="chart" label="조율 현황" active={view === "dashboard" || view === "respond" || view === "confirm"} onClick={() => setView("dashboard")} />
      <MenuItem icon="users" label="응답 현황" active={view === "members"} onClick={() => setView("members")} />
      <p className={`flex items-center gap-1.5 ${sectionLabel.replace("pt-4", "pt-4")}`}>
        준비
        {!confirmed && (
          <>
            <Icon name="lock" size={14} />
            <span className="font-normal">확정하면 열려요</span>
          </>
        )}
      </p>
      {PREP.map((p) => (
        <MenuItem key={p.id} icon={p.icon} label={p.label} active={view === p.id} disabled={!confirmed} onClick={() => setView(p.id)} />
      ))}
      <div className="min-h-6 flex-1" />
      <MenuItem icon="user" label="내 정보" href="/me" />
      <form action="/auth/signout" method="post">
        <button type="submit" className="flex h-10 w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm text-(--f-sub) transition-colors hover:bg-(--f-gray)">
          <Icon name="logout" />
          <span>로그아웃</span>
        </button>
      </form>
    </aside>
  );
}

function Stepper({ stage }: { stage: Stage }) {
  const cur = STAGES.findIndex((s) => s.id === stage);
  return (
    <ol className="flex items-center gap-3" aria-label="여행 단계">
      {STAGES.map((s, i) => {
        const done = i < cur;
        const now = i === cur;
        return (
          <li key={s.id} className="flex items-center gap-3" aria-current={now ? "step" : undefined}>
            {i > 0 && <span className={`h-0.5 w-8 rounded-[1px] ${i <= cur ? "bg-(--f-brand-100)" : "bg-(--f-line)"}`} aria-hidden />}
            <span className="flex items-center gap-2">
              <span
                className={`flex size-6 items-center justify-center rounded-full text-xs font-medium ${
                  done ? "bg-(--f-brand-100) text-(--f-brand)" : now ? "bg-(--f-brand) text-white" : "border-[1.5px] border-(--f-line) text-(--f-mute)"
                }`}
              >
                {done ? <Icon name="check" size={14} /> : i + 1}
              </span>
              <span className={`whitespace-nowrap text-sm ${now ? "font-medium text-(--f-text)" : done ? "text-(--f-sub)" : "text-(--f-mute)"}`}>{s.label}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function Header({ stage }: { stage: Stage }) {
  const { trip } = useRoomContext().data;
  let dday = "출발일 미정";
  let soon = false;
  if (trip.status === "confirmed" && trip.start_date) {
    const n = diffDays(todayISO(), trip.start_date);
    dday = n > 0 ? `출발까지 D-${n}` : n === 0 ? "오늘 출발" : "여행 중·다녀옴";
    soon = true;
  }
  return (
    <div className="flex h-[72px] shrink-0 items-center gap-6 border-b border-(--f-line) bg-(--f-card) px-8">
      <h1 className="min-w-0 flex-1 truncate text-lg font-bold tracking-[-0.005em]">{trip.name}</h1>
      <Stepper stage={stage} />
      <span className={`flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-medium ${soon ? "bg-(--f-brand-50) text-(--f-brand)" : "bg-(--f-gray) text-(--f-sub)"}`}>
        <Icon name="plane" size={16} />
        {dday}
      </span>
    </div>
  );
}

export default function DeskRoom({ stage, actionError, onInvite, inviteSlot }: { stage: Stage; actionError: string; onInvite: () => void; inviteSlot: React.ReactNode }) {
  const room = useRoomContext();
  const { data, isHost } = room;
  const { trip } = data;
  const confirmed = trip.status === "confirmed";
  const c = useMemo(() => coordinate(data), [data]);
  const [picked, setView] = useState<View>("dashboard");
  // 확정 전에는 준비 화면, 확정 후에는 조율 확정 화면을 열 수 없다
  const isPrep = PREP.some((p) => p.id === picked);
  const view: View = isPrep && !confirmed ? "dashboard" : (picked === "confirm" || picked === "respond") && confirmed ? "todo" : picked;
  const people = going(room.going.length);
  const b = summarizeBudget(data.expenses, room.going.length);
  const left = data.todos.filter((t) => !t.done).length;

  const showPanel = confirmed || isHost;

  return (
    <div className="desk fixed inset-0 z-50 flex bg-(--f-bg) text-(--f-text)">
      <Sidebar view={view} setView={setView} />
      <div className="flex min-w-0 flex-1 flex-col overflow-y-auto">
        <Header stage={stage} />
        <div className="flex flex-1 items-start">
          <div className="min-w-0 flex-1 space-y-6 pb-10 pl-8 pr-6 pt-7">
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
            {view === "todo" && (
              <>
                <PageTitle title="할 일" sub={`${data.todos.length}개 중 ${data.todos.length - left}개 끝냈어요`} />
                <TodoTab />
              </>
            )}
            {view === "schedule" && (
              <>
                <PageTitle title="일정" sub={trip.start_date && trip.end_date ? `${trip.start_date} ~ ${trip.end_date}${trip.destination ? ` · ${trip.destination}` : ""}` : undefined} />
                <ScheduleTab />
              </>
            )}
            {view === "budget" && (
              <>
                <PageTitle title="예산" sub={trip.budget_per_person ? `정한 1인 예산 ${Math.round(trip.budget_per_person / 10000).toLocaleString("ko-KR")}만 원` : undefined} />
                <BudgetTab />
              </>
            )}
            {view === "packing" && (
              <>
                <PageTitle title="준비물" sub="같이 챙길 것은 담당을 정해 두세요" />
                <PackingTab />
              </>
            )}
            {view === "settle" && (
              <>
                <PageTitle title="정산" sub={`지금까지 ${Math.round(b.actual / 10000).toLocaleString("ko-KR")}만 원 · ${people}이 나누면 1인 ${Math.round(b.actualPerPerson).toLocaleString("ko-KR")}원`} />
                <SettleTab />
              </>
            )}
            {view === "booking" && (
              <>
                <PageTitle title="예약 바로가기" sub="외부 사이트로 이동해요. 예약과 결제는 각 사이트에서 해요." />
                <BookingLinks />
              </>
            )}
          </div>
          {showPanel && (
            <div className="shrink-0 pb-10 pr-6 pt-7">
              <ManagePanel c={c} view={view} setView={setView} onInvite={onInvite} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const going = (n: number) => `${n}명`;
