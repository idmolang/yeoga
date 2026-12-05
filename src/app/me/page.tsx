// 내 정보: 이름 수정, 로그아웃, 회원 탈퇴

import { redirect } from "next/navigation";
import MeView from "@/components/me/MeView";
import type { HostedTrip } from "@/components/me/WithdrawSection";
import { ensureProfile, getProfile } from "@/lib/profile";
import { createClient, getUser } from "@/lib/supabase/server";

export const metadata = { title: "내 정보" };

export default async function MePage() {
  const user = await getUser();
  if (!user) redirect("/login?next=/me");
  const supabase = await createClient();

  // 프로필과, 탈퇴 때 방장을 넘길 수 있도록 내가 방장인 방을 동시에 받는다 (그 방의 다른 참여자는 방 목록이 있어야 읽는다)
  const [profileRow, { data: trips }] = await Promise.all([
    getProfile(supabase, user.id),
    supabase.from("trips").select("id, name").eq("host_id", user.id).order("created_at"),
  ]);
  const profile = ensureProfile(profileRow, "/me");
  const ids = (trips ?? []).map((t) => t.id);
  const { data: others } = ids.length
    ? await supabase
        .from("members")
        .select("trip_id, user_id, display_name")
        .in("trip_id", ids)
        .eq("withdrawn", false)
        .neq("user_id", user.id)
        .order("joined_at")
    : { data: [] };
  const hosted: HostedTrip[] = (trips ?? []).map((t) => ({
    id: t.id,
    name: t.name,
    others: (others ?? []).filter((m) => m.trip_id === t.id).map((m) => ({ userId: m.user_id, name: m.display_name })),
  }));

  return <MeView userId={user.id} name={profile.name} provider={String(user.app_metadata?.provider ?? "")} hosted={hosted} />;
}
