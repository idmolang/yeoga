// 메인·새 여행 화면 오른쪽 패널 내용: "새 여행을 만들어 볼까요?" (Figma 패널 내용 61:3246)

import Link from "next/link";
import FigmaIcon from "@/components/room/desk/FigmaIcon";
import ShellPanel, { PanelFrame, PanelStep } from "@/components/shell/Panel";
import { btnPrimaryL } from "@/components/shell/ui";

export default function HomePanel({ withButton = true }: { withButton?: boolean }) {
  return (
    <ShellPanel>
      <PanelFrame title="새 여행을 만들어 볼까요?" desc="여행방을 만들고 링크를 단톡방에 붙여 넣으면 돼요.">
        <PanelStep n={1} title="여행 이름 정하기" sub="예) 겨울 부산 여행" />
        <PanelStep n={2} title="후보 시기 고르기" sub="친구들은 이 안에서 되는 날을 골라요" />
        <PanelStep n={3} title="여행지 후보 올리기" sub="정하지 않았다면 친구들이 투표해요" />
        <PanelStep n={4} title="링크 보내기" sub="만들고 나면 초대 링크가 바로 나와요" />
        {withButton && (
          <div className="pt-1.5">
            <Link href="/new" className={`${btnPrimaryL} w-full`}>
              <FigmaIcon name="plus" size={18} />
              새 여행 만들기
            </Link>
          </div>
        )}
      </PanelFrame>
    </ShellPanel>
  );
}
