"use client";

// 내 정보: 일반 / 계정 / 위험 구역 탭 (Figma 남은 화면 v2 / 내 정보)

import Link from "next/link";
import { useState } from "react";
import ProfileForm from "@/components/me/ProfileForm";
import SettingCard from "@/components/me/SettingCard";
import WithdrawSection, { type HostedTrip } from "@/components/me/WithdrawSection";
import ShellPanel, { PanelFrame, PanelInfo } from "@/components/shell/Panel";
import { btnSecondary, ScreenTitle } from "@/components/shell/ui";

const TABS = [
  { id: "general", label: "일반" },
  { id: "account", label: "계정" },
  { id: "danger", label: "위험 구역" },
] as const;
type Tab = (typeof TABS)[number]["id"];

const PROVIDERS: Record<string, { name: string; bg: string }> = {
  kakao: { name: "카카오", bg: "#fee500" },
  google: { name: "구글", bg: "#ffffff" },
};

export default function MeView({ userId, name, provider, hosted }: { userId: string; name: string; provider: string; hosted: HostedTrip[] }) {
  const [tab, setTab] = useState<Tab>("general");
  const p = PROVIDERS[provider];

  return (
    <div className="flex max-w-[640px] flex-col gap-6">
      <ScreenTitle title="내 정보" sub="계정과 프로필을 관리해요." />

      <div role="tablist" aria-label="내 정보" className="flex gap-6 border-b border-(--f-line)">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`me-tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls="me-panel"
            onClick={() => setTab(t.id)}
            className={`-mb-px h-[42px] border-b-2 text-sm leading-[1.6] transition-colors ${tab === t.id ? "border-(--f-brand) font-medium text-(--f-text)" : "border-transparent text-(--f-sub) hover:text-(--f-text)"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div id="me-panel" role="tabpanel" aria-labelledby={`me-tab-${tab}`} className="flex flex-col gap-4">
        {tab === "general" && (
          <>
            <ProfileForm userId={userId} name={name} />
            <SettingCard title="개인정보 처리 안내" desc="여가가 어떤 정보를 모으고 어떻게 쓰는지 볼 수 있어요." footer={<Link href="/privacy" className={`${btnSecondary} w-[150px]`}>안내 보기</Link>} />
          </>
        )}
        {tab === "account" && (
          <>
            <SettingCard title="로그인 계정" desc="지금 이 계정으로 로그인했어요." footer={<p className="flex-1 text-xs leading-normal text-(--f-mute)">로그인 방법은 바꿀 수 없어요.</p>}>
              <div className="flex items-center gap-3 rounded-xl bg-(--f-gray) p-4">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-(--f-line) text-sm font-bold" style={{ background: p?.bg ?? "#fff" }} aria-hidden>{(p?.name ?? "소셜").slice(0, 1)}</span>
                <span className="flex min-w-0 flex-col">
                  <span className="text-sm font-medium leading-[1.6]">{p ? `${p.name} 계정` : "소셜 계정"}</span>
                  <span className="text-xs leading-normal text-(--f-sub)">{p ? `${p.name}로 로그인했어요` : "소셜 계정으로 로그인했어요"}</span>
                </span>
              </div>
            </SettingCard>
            <SettingCard
              title="로그아웃"
              desc="이 기기에서 로그아웃해요. 여행방과 응답은 그대로 남아 있어요."
              footer={
                <form action="/auth/signout" method="post">
                  <button type="submit" className={`${btnSecondary} w-[136px]`}>로그아웃</button>
                </form>
              }
            />
          </>
        )}
        {tab === "danger" && <WithdrawSection hosted={hosted} />}
      </div>

      <ShellPanel>
        {tab === "general" && (
          <PanelFrame title="도움말">
            <PanelInfo icon="me" title="이름은 여행방마다 따로 정할 수 있어요" sub="이미 참여한 방은 방 안에서 바꿔요" />
          </PanelFrame>
        )}
        {tab === "account" && (
          <PanelFrame title="도움말">
            <PanelInfo icon="me" title="다른 기기에서도 같은 계정으로" sub="같은 계정으로 로그인하면 여행 목록이 그대로 보여요" />
          </PanelFrame>
        )}
        {tab === "danger" && (
          <PanelFrame title="탈퇴하면 지워지는 것">
            <PanelInfo icon="me" title="닉네임·프로필 사진" />
            <PanelInfo icon="eungdap" title="내가 남긴 응답" />
            <PanelInfo icon="trip" title="방장인 여행방 (삭제를 고른 경우)" sub="넘기기를 고른 방은 새 방장에게 남아요" />
          </PanelFrame>
        )}
      </ShellPanel>
    </div>
  );
}
