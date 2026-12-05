// 개인정보 안내 (로그인 전에도 볼 수 있다). Figma 남은 화면 v2 / 개인정보 안내
// 실제 저장 내용과 맞춘다: 로그인 계정의 이메일도 로그인 서버(Supabase)에 저장되므로 그대로 적는다.

import Link from "next/link";
import ShellPanel, { PanelFrame, PanelInfo } from "@/components/shell/Panel";
import Logo from "@/components/Logo";
import { ScreenTitle } from "@/components/shell/ui";
import { getUser } from "@/lib/supabase/server";

export const metadata = { title: "개인정보 처리 안내" };

const SECTIONS: { id: string; title: string; body: string[] }[] = [
  {
    id: "collect",
    title: "모으는 정보",
    body: [
      "로그인할 때 받은 닉네임과 프로필 사진을 모아요. 이 둘이 여행방에서 친구들에게 보여요.",
      "로그인 계정의 이메일도 로그인 확인용으로 로그인 서버에 저장돼요. 여행방에는 보이지 않고, 다른 곳에 쓰지 않아요. (카카오 로그인은 이메일 제공에 동의하지 않으면 저장되지 않아요.)",
      "여행 설문 응답(가능한 날짜, 희망 예산 구간 등)과 지출·정산 기록은 여행방 안에서만 써요.",
    ],
  },
  { id: "use", title: "쓰는 곳", body: ["친구들이 여행방에서 서로를 알아보고, 응답을 모아 정리해 보여 주는 데 써요. 광고나 다른 목적으로 쓰지 않아요."] },
  {
    id: "store",
    title: "저장하는 곳",
    body: ["데이터는 Supabase에 저장하고, 웹 서비스는 Vercel로 운영해요. 로그인은 Kakao·Google 계정으로 해요. 이 회사들의 서버가 해외에 있어 개인정보가 국외로 옮겨질 수 있어요(국외 이전)."],
  },
  {
    id: "keep",
    title: "보관 기간",
    body: [
      "탈퇴할 때까지 보관하고, 탈퇴하면 바로 지워요. 닉네임·프로필 사진·이메일(로그인 정보)과 내 응답·의견·좋아요, 개인 준비물이 삭제돼요.",
      "내가 방장인 방은 삭제하거나 다른 참여자에게 넘길 수 있어요. 다른 사람과 연결된 지출·정산 기록은 남기되 내 이름은 \"탈퇴한 사용자\"로 바뀌어요.",
    ],
  },
  {
    id: "cookie",
    title: "쿠키",
    body: ["로그인 상태를 유지하기 위해 쿠키를 써요.", "광고나 방문 분석을 위한 쿠키는 쓰지 않아요.", "브라우저 설정에서 쿠키를 막을 수 있지만, 그러면 로그인이 유지되지 않아요."],
  },
  { id: "rights", title: "내 권리", body: ["내 정보에서 이름을 바꾸거나 탈퇴해 언제든 정보를 지울 수 있어요."] },
  { id: "contact", title: "문의", body: ["loveljh0927@naver.com"] },
];

export default async function PrivacyPage() {
  const user = await getUser();
  const body = (
    <div className="desk flex max-w-[640px] flex-col gap-6 bg-transparent">
      <ScreenTitle title="개인정보 처리 안내" sub="마지막 수정 2026년 12월" />

      <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
        <nav aria-label="목차" className="flex w-full shrink-0 flex-col gap-1 sm:sticky sm:top-6 sm:w-[150px]">
          <p className="pb-1 text-xs font-medium leading-normal text-(--f-mute)">목차</p>
          {SECTIONS.map((s) => (
            <a key={s.id} href={`#${s.id}`} className="flex h-9 items-center rounded-lg px-2 text-sm leading-[1.6] text-(--f-sub) transition-colors hover:bg-(--f-gray) hover:text-(--f-text)">{s.title}</a>
          ))}
        </nav>
        <div className="flex min-w-0 flex-1 flex-col gap-8">
          {SECTIONS.map((s) => (
            <section key={s.id} id={s.id} className="flex scroll-mt-6 flex-col gap-2">
              <h2 className="text-lg font-bold leading-[1.45] tracking-[-0.005em]">{s.title}</h2>
              {s.body.map((t) => (
                <p key={t} className="text-sm leading-[1.6] text-(--f-sub)">{t}</p>
              ))}
            </section>
          ))}
        </div>
      </div>

      <Link href="/" className="text-sm font-medium text-(--f-brand) underline">처음으로</Link>

      <ShellPanel inline={!user}>
        <PanelFrame title="한눈에 보기">
          <PanelInfo icon="me" title="여행방에는 닉네임·프로필 사진만 보여요" />
          <PanelInfo icon="lock" title="이메일은 로그인 확인용으로만 저장돼요" />
          <PanelInfo icon="delete" title="탈퇴하면 바로 지워요" />
          <PanelInfo icon="lock" title="해외 서버로 국외 이전이 있어요" />
        </PanelFrame>
      </ShellPanel>
    </div>
  );

  if (user) return body;

  // 로그인 전(랜딩 아래 링크로 온 경우): 앱 틀이 없으므로 새 디자인 위쪽 바 + 본문만 그린다
  return (
    <div className="desk flex min-h-svh flex-col bg-(--f-bg) text-(--f-text)">
      <div className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-(--f-line) bg-(--f-card) px-5 lg:h-16 lg:px-8">
        <Logo height={20} />
        <Link href="/login" className="text-sm font-medium text-(--f-sub) hover:text-(--f-text)">로그인</Link>
      </div>
      <div className="mx-auto w-full max-w-[640px] px-5 pb-10 pt-6 lg:pt-8">{body}</div>
    </div>
  );
}
