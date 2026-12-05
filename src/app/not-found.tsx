// 없는 주소: 새 디자인 안내 화면. 로그인 후에는 앱 틀 안에, 로그인 전에는 빈 배경 위에 그린다.

import StateNotice from "@/components/shell/StateNotice";
import { LinkButton } from "@/components/shell/ui";

export default function NotFound() {
  return (
    <div className="desk flex flex-1 items-start justify-center bg-transparent px-5">
      <StateNotice icon="trip" title="페이지를 찾을 수 없어요" desc="주소가 잘못됐거나 지워진 페이지예요.">
        <LinkButton href="/" className="w-36">처음으로</LinkButton>
      </StateNotice>
    </div>
  );
}
