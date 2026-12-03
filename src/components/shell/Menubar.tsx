"use client";

// 왼쪽 앱 메뉴바 (Figma 앱 메뉴바 54:2565·54:2611·54:2639·60:3369)
// 새 여행 만들기 · 내 여행 목록(단계 배지 + D-day) · 고른 여행 아래 여행 메뉴 · 내 정보 · 로그아웃

import Link from "next/link";
import { usePathname } from "next/navigation";
import FigmaIcon, { type FigmaIconName } from "@/components/room/desk/FigmaIcon";
import { useShell } from "@/components/shell/ShellContext";
import { ddayShort, listStage, stageLabel, type Stage } from "@/lib/stage";

export const TRIP_MENU: { id: string; label: string; icon: FigmaIconName; prep: boolean }[] = [
  { id: "dashboard", label: "조율 현황", icon: "jori", prep: false },
  { id: "members", label: "응답 현황", icon: "eungdap", prep: false },
  { id: "todo", label: "할 일", icon: "todo", prep: true },
  { id: "schedule", label: "일정", icon: "schedule", prep: true },
  { id: "budget", label: "예산", icon: "budget", prep: true },
  { id: "packing", label: "준비물", icon: "packing", prep: true },
  { id: "settle", label: "정산", icon: "settle", prep: true },
  { id: "booking", label: "예약 바로가기", icon: "booking", prep: true },
];

export const stageBadgeCls = (stage: Stage) => (stage === "prepare" ? "bg-(--f-ok-50) text-(--f-ok)" : "bg-(--f-brand-50) text-(--f-brand)");

const itemBase = "flex h-10 w-full shrink-0 items-center gap-2.5 rounded-lg px-3 text-left text-sm transition-colors";

function MenuItem({ icon, label, active, disabled, onClick, href, onNavigate }: { icon: FigmaIconName; label: string; active?: boolean; disabled?: boolean; onClick?: () => void; href?: string; onNavigate?: () => void }) {
  const cls = `${itemBase} ${active ? "bg-(--f-brand-50) font-medium text-(--f-brand)" : "text-(--f-sub) hover:bg-(--f-gray)"} ${disabled ? "pointer-events-none opacity-40" : ""}`;
  const inner = (
    <>
      <FigmaIcon name={icon} size={20} />
      <span className="min-w-0 flex-1 truncate">{label}</span>
    </>
  );
  return href ? (
    <Link href={href} onClick={onNavigate} className={cls} aria-current={active ? "page" : undefined}>{inner}</Link>
  ) : (
    <button type="button" className={cls} onClick={onClick} disabled={disabled} aria-current={active ? "page" : undefined}>{inner}</button>
  );
}

export default function Menubar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { trips, tripNav } = useShell();
  const currentCode = pathname.startsWith("/t/") ? decodeURIComponent(pathname.split("/")[2] ?? "") : "";

  return (
    <nav className="flex h-full min-h-0 w-full flex-col gap-1 overflow-y-auto border-r border-(--f-line) bg-(--f-card) px-4 py-5" aria-label="앱 메뉴">
      <Link href="/" onClick={onNavigate} className="flex shrink-0 items-center gap-2.5 pb-3 pl-2">
        <span className="flex size-8 items-center justify-center rounded-[9px] bg-(--f-brand) text-white"><FigmaIcon name="plane" size={18} /></span>
        <span className="text-lg font-bold leading-[1.45] tracking-[-0.005em] text-(--f-text)">여가</span>
      </Link>
      <Link href="/new" onClick={onNavigate} className="flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-(--f-brand) px-5 text-[15px] font-bold text-white transition hover:brightness-110 active:brightness-90">
        <FigmaIcon name="plus" size={18} />
        새 여행 만들기
      </Link>
      <p className="shrink-0 pb-1.5 pl-3 pt-4 text-xs font-medium text-(--f-mute)">내 여행</p>

      {trips && trips.length === 0 && (
        <p className="px-3 py-2 text-xs leading-[1.6] text-(--f-mute)">아직 여행이 없어요. 새 여행을 만들거나 친구가 보낸 링크로 들어와요.</p>
      )}
      {(trips ?? []).map((t) => {
        const stage = listStage(t, t.responses[0]?.count ?? 0);
        const here = t.invite_code === currentCode;
        return (
          <div key={t.id} className="flex shrink-0 flex-col gap-1">
            <Link
              href={`/t/${t.invite_code}`}
              onClick={onNavigate}
              aria-current={here ? "page" : undefined}
              className={`flex w-full flex-col items-start gap-1 rounded-lg px-3 py-[9px] transition-colors ${here ? "bg-(--f-brand-50)" : "hover:bg-(--f-gray)"}`}
            >
              <span className="w-full truncate text-sm leading-[1.6] text-(--f-text)">{t.name}</span>
              <span className="flex w-full items-center gap-1.5">
                <span className={`rounded-md px-1.5 py-px text-[11px] font-medium leading-normal ${stageBadgeCls(stage)}`}>{stageLabel(stage)}</span>
                <span className="text-xs leading-normal text-(--f-mute)">{ddayShort(t)}</span>
              </span>
            </Link>
            {here && tripNav && (
              <div className="flex flex-col gap-0.5 pb-1 pl-3">
                {TRIP_MENU.map((m) => (
                  <MenuItem
                    key={m.id}
                    icon={m.icon}
                    label={m.label}
                    active={tripNav.view === m.id || (m.id === "dashboard" && (tripNav.view === "respond" || tripNav.view === "confirm"))}
                    disabled={m.prep && !tripNav.confirmed}
                    onClick={() => { tripNav.setView(m.id); onNavigate?.(); }}
                  />
                ))}
              </div>
            )}
          </div>
        );
      })}

      <div className="min-h-4 flex-1" />
      <MenuItem icon="me" label="내 정보" href="/me" active={pathname === "/me"} onNavigate={onNavigate} />
      <form action="/auth/signout" method="post" className="shrink-0">
        <button type="submit" className={`${itemBase} text-(--f-sub) hover:bg-(--f-gray)`}>
          <FigmaIcon name="logout" size={20} />
          <span>로그아웃</span>
        </button>
      </form>
    </nav>
  );
}
