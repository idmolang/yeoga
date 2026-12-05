import type { ReactNode } from "react";
import FigmaIcon from "@/components/room/desk/FigmaIcon";

/** 준비 탭의 추가 입력칸: 접고 펴는 흰 카드 (제목 줄의 파란 추가 버튼이 openAdd 로 연다) */
export default function AddPanel({ title, children, id }: { title: string; children: ReactNode; id?: string }) {
  return (
    <details id={id} className="group rounded-2xl border border-(--f-line) bg-(--f-card)">
      <summary className="flex list-none items-center gap-3 px-4 py-3.5 text-[15px] font-bold text-(--f-text) lg:px-6 [&::-webkit-details-marker]:hidden">
        <span className="flex size-8 items-center justify-center rounded-lg bg-(--f-brand-50) text-(--f-brand)" aria-hidden>
          <FigmaIcon name="plus" size={18} />
        </span>
        {title}
        <FigmaIcon name="right" size={16} className="ml-auto text-(--f-mute) transition-transform group-open:rotate-90" />
      </summary>
      <div className="border-t border-(--f-line) px-4 py-4 lg:px-6 lg:py-5">{children}</div>
    </details>
  );
}
