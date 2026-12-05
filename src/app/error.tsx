"use client";

// 화면을 그리다 오류가 났을 때: 새 디자인 안내 화면 + 다시 시도

import StateNotice from "@/components/shell/StateNotice";
import { btnPrimary, LinkButton } from "@/components/shell/ui";

export default function Error({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <div className="desk flex flex-1 items-start justify-center bg-transparent px-5">
      <StateNotice icon="trip" title="화면을 불러오지 못했어요" desc="잠시 후 다시 시도해 주세요.">
        <button type="button" onClick={() => retry()} className={`${btnPrimary} w-36`}>다시 시도</button>
        <LinkButton href="/" variant="secondary" className="w-36">처음으로</LinkButton>
      </StateNotice>
    </div>
  );
}
