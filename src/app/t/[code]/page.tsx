// 초대 링크 /t/{초대코드}
// - 로그인 안 했으면 로그인 → 다시 이 주소로 돌아온다
// - 참여 전이면 참여하기, 참여했으면 여행방을 보여준다 (방 데이터는 서버에서 미리 받아 넘긴다)

import { redirect } from "next/navigation";
import JoinCard from "@/components/room/JoinCard";
import TripRoom from "@/components/room/TripRoom";
import SetHeader from "@/components/shell/SetHeader";
import StateNotice from "@/components/shell/StateNotice";
import { LinkButton } from "@/components/shell/ui";
import { loadRoomByCode, previewTrip } from "@/lib/db";
import { ensureProfile, getProfile } from "@/lib/profile";
import { createClient, getUser } from "@/lib/supabase/server";

export default async function TripPage({ params, searchParams }: PageProps<"/t/[code]">) {
  const { code } = await params;
  const { created } = await searchParams;
  const user = await getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/t/${code}`)}`);
  const supabase = await createClient();

  // 프로필·방 미리보기·방 전체 데이터를 동시에 받는다 (방 데이터는 참여자일 때만 나온다)
  const [profileRow, preview, room] = await Promise.all([
    getProfile(supabase, user.id),
    previewTrip(supabase, code).catch(() => null),
    loadRoomByCode(supabase, code).catch(() => null),
  ]);
  const profile = ensureProfile(profileRow, `/t/${code}`);
  if (!preview) {
    return (
      <StateNotice icon="trip" title="여행을 찾을 수 없어요" desc="링크가 잘못됐거나 방장이 여행방을 지웠을 수 있어요. 방장에게 링크를 다시 받아 주세요.">
        <SetHeader crumbs={["여행을 찾을 수 없음"]} />
        <LinkButton href="/" className="w-36">내 여행으로</LinkButton>
      </StateNotice>
    );
  }

  if (!preview.is_member) return <JoinCard code={code} preview={preview} defaultName={profile.name} />;

  return <TripRoom key={preview.id} tripId={preview.id} me={user.id} created={created === "1"} initial={room?.trip.id === preview.id ? room : null} />;
}
