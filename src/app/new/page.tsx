import PageHeading from "@/components/PageHeading";
// F-01 방 만들기 (로그인 필요)

import { redirect } from "next/navigation";
import CreateTripForm from "@/components/CreateTripForm";
import { requireProfile } from "@/lib/profile";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "방 만들기" };

export default async function NewTripPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login?next=/new");
  const profile = await requireProfile(supabase, data.user, "/new");
  return <><PageHeading eyebrow="새로운 여행의 시작" title="이번엔 어디로 떠날까요?" description="여행방을 만들고 링크 하나로 친구들을 모아 보세요." icon="plane" /><CreateTripForm defaultHostName={profile.name} /></>;
}
