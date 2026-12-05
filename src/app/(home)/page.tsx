// 메인: 로그인 전에는 랜딩, 로그인 후에는 "지금 챙길 것" (Figma 남은 화면 v2 / 메인)
// 로그인 확인은 한 번(getUser, layout 과 공유), 그다음 프로필·여행 목록·요약을 동시에 받는다.

import Landing from "@/components/Landing";
import HomeView from "@/components/shell/HomeView";
import { loadAttention, loadDigests } from "@/lib/attention";
import { listMyTrips, type TripListItem } from "@/lib/db";
import { ensureProfile, getProfile } from "@/lib/profile";
import { createClient, getUser } from "@/lib/supabase/server";

export default async function HomePage() {
  const user = await getUser();
  if (!user) return <Landing />;

  const supabase = await createClient();
  const [profileRow, list, digests] = await Promise.all([
    getProfile(supabase, user.id),
    listMyTrips(supabase).then(
      (trips) => ({ trips, failed: false }),
      () => ({ trips: [] as TripListItem[], failed: true }),
    ),
    loadDigests(supabase).catch(() => null),
  ]);
  const profile = ensureProfile(profileRow, "/");
  const { trips, failed } = list;
  const attention = await loadAttention(supabase, trips, user.id, digests);

  return (
    <>
      {failed && <p role="alert" className="mb-4 max-w-[640px] rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">여행 목록을 불러오지 못했어요. 잠시 후 새로고침해 주세요.</p>}
      <HomeView name={profile.name} attention={attention} hasTrips={trips.length > 0} />
    </>
  );
}
