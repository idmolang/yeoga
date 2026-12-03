// 메인: 로그인 전에는 화면을 꽉 채우는 큰 섹션 소개, 로그인 후에는 "다같이 여행가자!" 버튼과 내 방 목록 (F-04)

import Link from "next/link";
import Landing from "@/components/Landing";
import BottomCTA from "@/components/BottomCTA";
import EmptyState from "@/components/EmptyState";
import TripArtwork from "@/components/TripArtwork";
import Reveal from "@/components/Reveal";
import { badge, badgeTone, h2, muted, primaryButtonXl } from "@/components/styles";
import { formatRange } from "@/lib/date";
import { listMyTrips, type TripListItem } from "@/lib/db";
import { requireProfile } from "@/lib/profile";
import { ddayText, stageLabel, stageOf } from "@/lib/stage";
import { createClient } from "@/lib/supabase/server";

const bigButton = `${primaryButtonXl} w-full`;
export default async function HomePage() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) return <Landing />;
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  const user = data.user;

  if (!user) return <Landing />;

  await requireProfile(supabase, user, "/");
  const result = await listMyTrips(supabase).then((trips) => ({ trips, loadFailed: false })).catch(() => ({ trips: [] as TripListItem[], loadFailed: true }));
  const { trips, loadFailed } = result;
  const hosted = trips.filter((t) => t.host_id === user.id);
  const joined = trips.filter((t) => t.host_id !== user.id);

  return (
    <div className="space-y-10">
      <header className="dashboard-hero">
        <div><span className="eyebrow">OUR NEXT TRIP</span><h1>우리의 다음 여행</h1><p>모으고, 맞추고, 함께 준비해요.<br />떠나는 날까지 여가에서.</p></div>
        <TripArtwork />
      </header>
      {loadFailed && <p role="alert" className="next-step-hint">여행 목록을 불러오지 못했어요. 잠시 후 새로고침해 주세요.</p>}
      {loadFailed ? null : trips.length === 0 ? (
        <EmptyState icon="calendar" title="아직 여행이 없어요">
          여행 방을 만들고 단톡방에 링크를 보내 보세요.
          <br />
          친구가 보낸 링크로 들어와도 여기에 보여요.
        </EmptyState>
      ) : (
        <>
      <TripSection title="내가 만든 방" trips={hosted} userId={user.id} empty="아직 만든 방이 없어요." />
      <TripSection title="참여한 방" trips={joined} userId={user.id} empty="초대 링크로 참여한 방이 여기에 보여요." />
        </>
      )}

      <p className={`text-center ${muted}`}>
        <Link href="/privacy" className="underline">
          개인정보 안내
        </Link>
      </p>

      <BottomCTA>
        <Link href="/new" className={bigButton}>
          새 여행 만들기
        </Link>
      </BottomCTA>
    </div>
  );
}

function TripSection({ title, trips, empty, userId }: { title: string; trips: TripListItem[]; empty: string; userId: string }) {
  return (
    <Reveal as="section" className="space-y-4">
      <h2 className={h2}>{title}</h2>
      {trips.length === 0 ? (
        <EmptyState icon="trip" title={empty} />
      ) : (
        <ul className="space-y-4">
          {trips.map((t, i) => {
            const stage = stageOf(t, t.responses[0]?.count ?? 0);
            return (
              <Reveal as="li" index={i} key={t.id}>
                <Link
                  href={`/t/${t.invite_code}`}
                  className="trip-list-card space-y-3"
                >
                  <span className="flex items-start justify-between gap-3">
                    <span className="min-w-0 truncate text-xl font-bold leading-snug tracking-[-0.01em]">{t.name}</span>
                    <span className={`${badge} ${t.host_id === userId ? badgeTone.gray : badgeTone.sky}`}>{t.host_id === userId ? "방장" : "참여"}</span>
                  </span>
                  <span className="block text-sm text-text-secondary">
                    {stageLabel(stage)} · {t.members[0]?.count ?? 0}명 · {t.start_date && t.end_date ? formatRange(t.start_date, t.end_date) : `후보 ${formatRange(t.window_start, t.window_end)}`}
                    {" · "}
                    <span className="font-semibold text-brand-text">{ddayText(t)}</span>
                  </span>
                </Link>
              </Reveal>
            );
          })}
        </ul>
      )}
    </Reveal>
  );
}
