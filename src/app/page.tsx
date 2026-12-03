// 메인: 로그인 전에는 랜딩, 로그인 후에는 "지금 챙길 것" (Figma 남은 화면 v2 / 메인)

import Landing from "@/components/Landing";
import HomeView from "@/components/shell/HomeView";
import { loadAttention } from "@/lib/attention";
import { listMyTrips, type TripListItem } from "@/lib/db";
import { requireProfile } from "@/lib/profile";
import { createClient } from "@/lib/supabase/server";

export default async function HomePage() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) return <Landing />;
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  const user = data.user;

  if (!user) return <Landing />;

  const profile = await requireProfile(supabase, user, "/");
  let trips: TripListItem[] = [];
  let failed = false;
  try {
    trips = await listMyTrips(supabase);
  } catch {
    failed = true;
  }
  const attention = await loadAttention(supabase, trips, user.id);

  return (
    <>
      {failed && <p role="alert" className="mb-4 max-w-[640px] rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">여행 목록을 불러오지 못했어요. 잠시 후 새로고침해 주세요.</p>}
      <HomeView name={profile.name} attention={attention} hasTrips={trips.length > 0} />
    </>
  );
}
