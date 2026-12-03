// 내 정보: 이름 수정, 로그아웃, 회원 탈퇴

import { redirect } from "next/navigation";
import MeView from "@/components/me/MeView";
import type { HostedTrip } from "@/components/me/WithdrawSection";
import { requireProfile } from "@/lib/profile";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "내 정보" };

export default async function MePage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user) redirect("/login?next=/me");
  const profile = await requireProfile(supabase, user, "/me");

  // 탈퇴 때 방장을 넘길 수 있도록, 내가 방장인 방과 그 방의 다른 참여자
  const { data: trips } = await supabase.from("trips").select("id, name").eq("host_id", user.id).order("created_at");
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
