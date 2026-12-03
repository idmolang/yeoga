// 메인(로그인 후) "지금 챙길 것": 응답을 기다리는 여행 / 확정을 기다리는 여행 / 다가오는 여행

import Link from "next/link";
import CopyInviteButton from "@/components/shell/CopyInviteButton";
import HomePanel from "@/components/shell/HomePanel";
import FigmaIcon, { type FigmaIconName } from "@/components/room/desk/FigmaIcon";
import { btnPrimary, btnSecondary, LinkButton, ScreenTitle, whiteCard } from "@/components/shell/ui";
import type { Attention, AttentionItem } from "@/lib/attention";
import { diffDays, formatKDateTight, formatKRangeTight, todayISO } from "@/lib/date";
import { listStage, stageLabel } from "@/lib/stage";

function Group({ icon, title, children }: { icon: FigmaIconName; title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="flex items-center gap-2 text-base font-bold leading-normal text-(--f-text)">
        <FigmaIcon name={icon} size={18} />
        {title}
      </h2>
      {children}
    </section>
  );
}

function TripCard({ item, children }: { item: AttentionItem; children: React.ReactNode }) {
  const { trip, data } = item;
  const stage = listStage(trip, data.responses.length);
  return (
    <article className={whiteCard}>
      <div className="flex items-center gap-2.5">
        <h3 className="min-w-0 flex-1 truncate text-lg font-bold leading-[1.45] tracking-[-0.005em]">{trip.name}</h3>
        <span className={`shrink-0 rounded-lg px-2 py-[3px] text-xs font-medium ${stage === "prepare" ? "bg-(--f-ok-50) text-(--f-ok)" : "bg-(--f-brand-50) text-(--f-brand)"}`}>{stageLabel(stage)}</span>
      </div>
      {children}
    </article>
  );
}

function Progress({ value, max, label, tone = "brand" }: { value: number; max: number; label: string; tone?: "brand" | "ok" }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div className="flex items-center gap-3">
      <div className="h-2 min-w-px flex-1 overflow-hidden rounded bg-(--f-gray)" role="progressbar" aria-valuenow={value} aria-valuemax={max} aria-label={label}>
        <div className={`h-2 rounded ${tone === "ok" ? "bg-(--f-ok)" : "bg-(--f-brand)"}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="whitespace-nowrap text-xs font-medium leading-normal">{label}</span>
    </div>
  );
}

const line = "text-sm leading-[1.6] text-(--f-sub)";
const actions = "flex flex-wrap items-start justify-end gap-2 pt-1";

export default function HomeView({ name, attention, hasTrips }: { name: string; attention: Attention; hasTrips: boolean }) {
  const { responding, confirming, upcoming } = attention;
  const count = responding.length + confirming.length + upcoming.length;

  return (
    <div className="flex max-w-[640px] flex-col gap-6">
      <ScreenTitle title="지금 챙길 것" sub={count > 0 ? `${name}님이 확인할 여행이 ${count}개 있어요.` : hasTrips ? "지금 챙길 일은 없어요." : undefined} />

      {!hasTrips && (
        <>
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-(--f-line) bg-(--f-card) px-6 py-10 text-center">
            <span className="flex size-16 items-center justify-center rounded-full bg-(--f-brand-50) text-(--f-brand)"><FigmaIcon name="trip" size={28} /></span>
            <h2 className="text-lg font-bold leading-[1.45]">아직 챙길 여행이 없어요</h2>
            <p className={line}>새 여행을 만들고 단톡방에 링크를 보내 보세요.</p>
            <LinkButton href="/new" className="w-48"><FigmaIcon name="plus" size={18} />새 여행 만들기</LinkButton>
          </div>
          <div className="flex flex-col gap-1 rounded-2xl border border-(--f-line) bg-(--f-card) p-6">
            <h2 className="text-base font-bold leading-normal">친구에게 링크를 받았나요?</h2>
            <p className={line}>받은 링크를 누르면 그 여행이 왼쪽 목록에 생겨요.</p>
          </div>
        </>
      )}

      {hasTrips && count === 0 && (
        <div className={`${whiteCard} items-start`}>
          <p className={line}>응답이 필요하거나 확정할 여행, 곧 떠날 여행이 생기면 여기에 모아 보여 줘요. 왼쪽 목록에서 여행을 골라 현황을 볼 수도 있어요.</p>
        </div>
      )}

      {responding.length > 0 && (
        <Group icon="eungdap" title="응답을 기다리는 여행">
          {responding.map((it) => (
            <TripCard key={it.trip.id} item={it}>
              <p className={line}>
                {it.iNeedToRespond && <strong className="font-bold text-(--f-brand)">내 응답이 필요해요 · </strong>}
                응답 마감 {formatKDateTight(it.trip.response_deadline)}
                {it.waiting.length > 0 && ` · 아직 응답하지 않은 친구: ${it.waiting.join(", ")}`}
              </p>
              <Progress value={it.responded} max={it.total} label={`응답 ${it.responded}/${it.total}명`} />
              <div className={actions}>
                <CopyInviteButton trip={it.trip} />
                <Link href={`/t/${it.trip.invite_code}`} className={`${btnPrimary} min-w-[168px]`}>{it.iNeedToRespond ? "내 응답하기" : "조율 현황 보기"}</Link>
              </div>
            </TripCard>
          ))}
        </Group>
      )}

      {confirming.length > 0 && (
        <Group icon="check" title="확정을 기다리는 여행">
          {confirming.map((it) => (
            <TripCard key={it.trip.id} item={it}>
              <p className={line}>
                {it.waiting.length === 0 ? "모두 응답했어요" : "응답이 마감됐어요"}
                {it.period ? ` · 모두 되는 날 ${formatKRangeTight(it.period.start, it.period.end)}` : " · 모두 되는 날은 아직 없어요"}
              </p>
              <div className={actions}>
                <Link href={`/t/${it.trip.invite_code}?view=confirm`} className={`${btnPrimary} min-w-[178px]`}><FigmaIcon name="check" size={18} />확정하러 가기</Link>
              </div>
            </TripCard>
          ))}
        </Group>
      )}

      {upcoming.length > 0 && (
        <Group icon="plane" title="다가오는 여행">
          {upcoming.map((it) => {
            const t = it.trip;
            const n = t.start_date ? diffDays(todayISO(), t.start_date) : 0;
            return (
              <TripCard key={t.id} item={it}>
                <p className={line}>
                  {t.start_date && t.end_date ? formatKRangeTight(t.start_date, t.end_date) : "날짜 미정"} · {n > 0 ? `출발까지 D-${n}` : "오늘 출발"}
                </p>
                <Progress value={it.todosDone} max={it.todosTotal} label={`할 일 ${it.todosDone}/${it.todosTotal}`} tone="ok" />
                <div className={actions}>
                  <Link href={`/t/${t.invite_code}`} className={`${btnSecondary} min-w-[126px]`}>준비 보기</Link>
                </div>
              </TripCard>
            );
          })}
        </Group>
      )}

      <HomePanel />
    </div>
  );
}
