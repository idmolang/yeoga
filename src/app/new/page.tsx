// F-01 방 만들기 (로그인 필요)

import { redirect } from "next/navigation";
import CreateTripForm from "@/components/CreateTripForm";
import { requireProfile } from "@/lib/profile";
import { createClient, getUser } from "@/lib/supabase/server";

export const metadata = { title: "새 여행 만들기" };

export default async function NewTripPage() {
  const user = await getUser();
  if (!user) redirect("/login?next=/new");
  const supabase = await createClient();
  const profile = await requireProfile(supabase, user, "/new");
  return <CreateTripForm defaultHostName={profile.name} />;
}
