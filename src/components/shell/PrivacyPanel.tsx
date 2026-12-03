// "모으는 정보" 패널 (Figma 패널 내용 61:3412). 실제 저장 내용에 맞춰 이메일 줄을 더했다.

import ShellPanel, { PanelFrame, PanelInfo } from "@/components/shell/Panel";

export default function PrivacyPanel({ inline = false }: { inline?: boolean }) {
  return (
    <ShellPanel inline={inline}>
      <PanelFrame title="모으는 정보">
        <PanelInfo icon="me" title="닉네임" sub="여행방에서 친구들에게 보이는 이름" />
        <PanelInfo icon="eungdap" title="프로필 사진" sub="로그인한 계정의 사진" />
        <PanelInfo icon="lock" title="계정 이메일" sub="로그인 확인용으로만 저장돼요. 여행방에는 보이지 않아요" />
        <PanelInfo icon="lock" title="저장 위치" sub="Supabase·Vercel (해외 서버로 국외 이전돼요)" />
        <PanelInfo icon="delete" title="탈퇴하면" sub="저장한 정보를 바로 지워요" />
      </PanelFrame>
    </ShellPanel>
  );
}
