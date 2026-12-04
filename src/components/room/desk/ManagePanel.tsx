"use client";

// 오른쪽 관리 패널 (남색). 확정 전: 조율 요약(방장만) / 확정 후: 준비 요약(방장은 관리 버튼 포함)

import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import type { View } from "@/components/room/desk/DeskRoom";
import { bucketCounts, manWon, wonKo } from "@/components/room/desk/format";
import Icon, { type IconName } from "@/components/room/desk/Icons";
import { useRoomContext } from "@/components/room/RoomContext";
import { summarizeBudget } from "@/lib/budget";
import type { Coordination } from "@/lib/coordinate";
import { diffDays, formatRange, todayISO, weekdayLabel } from "@/lib/date";
import { deleteTrip, updateTrip } from "@/lib/db";
import { settle } from "@/lib/settle";
import { inviteUrl } from "@/lib/share";
import { responsesOpen } from "@/lib/stage";

const subscribe = () => () => {};

function Stat({ label, value, sub, className = "", children }: { label: string; value: string; sub?: string; className?: string; children?: React.ReactNode }) {
  return (
    <div className={`flex flex-col gap-1 rounded-2xl bg-(--f-panel-card) p-4 ${className}`}>
      <p className="text-xs font-medium text-(--f-panel-sub)">{label}</p>
      <p className="text-[30px] font-black leading-[1.25] tracking-[-0.02em] text-white">{value}</p>
      {children}
      {sub && <p className="text-xs text-(--f-panel-sub)">{sub}</p>}
    </div>
  );
}

function PanelButton({ icon, label, onClick, primary }: { icon: IconName; label: string; onClick: () => void; primary?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex h-12 w-full items-center justify-center gap-2 rounded-xl px-5 text-[15px] font-bold text-white transition-colors ${
        primary ? "bg-(--f-brand) hover:brightness-110 active:brightness-90" : "border border-(--f-panel-line) bg-(--f-panel-card) hover:brightness-125 active:brightness-90"
      }`}
    >
      <Icon name={icon} size={18} />
      {label}
    </button>
  );
}

export default function ManagePanel({ c, view, setView, onInvite }: { c: Coordination; view: View; setView: (v: View) => void; onInvite: () => void }) {
  void view;
  const { data, isHost, supabase, run, me, going } = useRoomContext();
  const router = useRouter();
  const { trip } = data;
  const origin = useSyncExternalStore(subscribe, () => window.location.origin, () => "");
  const [copied, setCopied] = useState(false);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl(origin, trip.invite_code));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      onInvite(); // 복사가 막힌 브라우저에서는 초대 안내 상자를 열어 직접 복사하게 한다
    }
  };

  if (trip.status === "confirmed") {
    const start = trip.start_date;
    const n = start ? diffDays(todayISO(), start) : 0;
    const [, sm, sd] = (start ?? "0000-00-00").split("-").map(Number);
    const ampm = trip.depart_time ? (Number(trip.depart_time.slice(0, 2)) < 12 ? "오전" : "오후") : "오전";
    const result = settle(data.expenses, going.map((m) => m.user_id));
    const done = (f: string, t: string, a: number) => data.settlements.some((s) => s.from_id === f && s.to_id === t && s.amount === a && s.done);
    const remain = result.transfers.filter((t) => !done(t.from, t.to, t.amount));
    const send = remain.filter((t) => t.from === me).length;
    const recv = remain.filter((t) => t.to === me).length;
    const total = data.todos.length;
    const doneN = data.todos.filter((t) => t.done).length;
    const pct = total ? Math.round((doneN / total) * 100) : 0;
    const b = summarizeBudget(data.expenses, going.length);

    return (
      <aside className="flex w-full flex-col gap-3 rounded-[20px] bg-(--f-navy) p-6 lg:w-80" aria-label="준비 요약">
        <div className="flex items-center pb-1 leading-normal">
          <h2 className="flex-1 text-base font-bold text-white">준비 요약</h2>
          {start && <p className="text-xs text-(--f-panel-sub)">{sm}월 {sd}일 출발 확정</p>}
        </div>
        <div className="flex gap-3">
          <Stat className="min-w-0 flex-1" label="출발" value={!start ? "-" : n > 0 ? `D-${n}` : n === 0 ? "D-DAY" : "다녀옴"} sub={start ? `${sm}월 ${sd}일(${weekdayLabel(start)}) ${ampm}` : undefined} />
          <Stat className="min-w-0 flex-1" label="남은 정산" value={`${remain.length}건`} sub={`보낼 돈 ${send} · 받을 돈 ${recv}`} />
        </div>
        <Stat label="할 일 진행률" value={`${pct}%`} sub={`${total}개 중 ${doneN}개 끝냈어요`}>
          <div className="h-1.5 overflow-hidden rounded-full bg-(--f-panel-line)" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="할 일 진행률">
            <div className="h-full rounded-full bg-(--f-brand)" style={{ width: `${pct}%` }} />
          </div>
        </Stat>
        <Stat
          label="총 지출"
          value={manWon(b.actual)}
          sub={`${trip.budget_per_person ? `1인 예산 ${manWon(trip.budget_per_person)} · ` : ""}1인 ${wonKo(b.actualPerPerson)} 썼어요`}
        />
        {isHost && (
          <div className="flex flex-col items-stretch gap-2 pt-2">
            <PanelButton icon="clock" label="출발·귀가 시간 바꾸기" onClick={() => setView("schedule")} />
            <button
              type="button"
              className="flex h-10 items-center justify-center gap-1.5 text-xs text-(--f-panel-sub) hover:text-white"
              onClick={async () => {
                if (!confirm(`"${trip.name}" 방을 삭제할까요? 모든 참여자의 응답과 계획이 지워지고 되돌릴 수 없어요.`)) return;
                if (await run(() => deleteTrip(supabase, trip.id))) router.push("/");
              }}
            >
              <Icon name="trash" size={14} />
              방 삭제
            </button>
          </div>
        )}
      </aside>
    );
  }

  // 확정 전 (방장만 볼 수 있다)
  const open = responsesOpen(trip);
  const waiting = Math.max(c.memberCount - c.responseCount, 0);
  const top = c.destinations[0];
  const period = c.periods[0];
  const counts = bucketCounts(data.responses.map((r) => r.budget));
  const maxCount = Math.max(...counts.map((x) => x.count), 0);
  const topBucket = maxCount > 0 ? counts.find((x) => x.count === maxCount) : undefined;

  return (
    <aside className="flex w-full flex-col gap-3 rounded-[20px] bg-(--f-navy) p-6 lg:w-80" aria-label="조율 요약">
      <div className="flex items-center pb-1 leading-normal">
        <h2 className="flex-1 text-base font-bold text-white">조율 요약</h2>
        <p className="text-xs text-(--f-panel-sub)">{open ? "확정 전" : "확정 전 · 마감됨"}</p>
      </div>
      <div className="flex gap-3">
        <Stat className="min-w-0 flex-1" label="응답 현황" value={`${c.responseCount}/${c.memberCount}명`} sub={open ? (waiting ? `${waiting}명 남았어요` : "모두 응답했어요") : "응답 마감됨"} />
        {trip.destination_fixed ? (
          <Stat className="min-w-0 flex-1" label="여행지" value={trip.destination ?? "-"} sub="정해진 여행지" />
        ) : (
          <Stat
            className="min-w-0 flex-1"
            label="여행지 1위"
            value={top && top.voters.length > 0 ? top.option.name : "-"}
            sub={top && top.voters.length > 0 ? `${c.responseCount}명 중 ${top.voters.length}명` : "아직 투표가 없어요"}
          />
        )}
      </div>
      <Stat
        label="모두 되는 날"
        value={period ? formatRange(period.start, period.end).replace(/\./g, ".") : "-"}
        sub={period ? `${weekdayLabel(period.start)} ~ ${weekdayLabel(period.end)} · ${period.days - 1}박 ${period.days}일 · 응답한 ${c.responseCount}명 기준` : "전원 가능한 기간이 없어요"}
      />
      <Stat
        label="추천 예산 (1인)"
        value={topBucket ? topBucket.value : "-"}
        sub={topBucket ? `가장 많이 고른 구간 · ${c.responseCount}명 중 ${topBucket.count}명` : "아직 응답이 없어요"}
      />
      <div className="flex flex-col items-stretch gap-2 pt-2">
        <PanelButton icon="copy" label={copied ? "복사했어요" : "초대 링크 복사"} onClick={copyLink} />
        {trip.status === "collecting" ? (
          <PanelButton
            icon="target"
            label="응답 마감"
            onClick={() => confirm("응답을 마감할까요? 참여자가 더 이상 응답을 고칠 수 없어요.") && run(() => updateTrip(supabase, trip.id, { status: "closed" }))}
          />
        ) : (
          <PanelButton icon="refresh" label="응답 다시 받기" onClick={() => run(() => updateTrip(supabase, trip.id, { status: "collecting" }))} />
        )}
        <PanelButton icon="check" label="확정하기" primary onClick={() => setView("confirm")} />
      </div>
    </aside>
  );
}

