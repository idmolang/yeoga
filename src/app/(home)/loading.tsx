// 메인 "지금 챙길 것"을 받는 동안의 자리 표시 (메뉴바·헤더는 layout 이 먼저 그린다).
// 0.3초 안에 내용이 오면 보이지 않는다(.loading-delayed). 늦을 때는 HomeView 의 제목 + 묶음 제목 + 카드 1장과
// 같은 줄 높이·간격으로 그려서, 내용이 들어올 때 위쪽이 밀리지 않게 한다.

import { whiteCard } from "@/components/shell/ui";

const bar = "rounded-md bg-(--f-gray) motion-safe:animate-pulse";

export default function Loading() {
  return (
    <div className="loading-delayed flex max-w-[640px] flex-col gap-6" aria-busy="true">
      <p className="sr-only" role="status">불러오는 중이에요</p>

      {/* ScreenTitle: 제목 28px×1.4, 설명 14px×1.6 */}
      <div className="flex flex-col gap-1" aria-hidden>
        <div className="flex h-[39px] items-center"><div className={`${bar} h-7 w-40`} /></div>
        <div className="flex h-[22px] items-center"><div className={`${bar} h-3.5 w-64`} /></div>
      </div>

      {/* Group: 묶음 제목 16px×1.5 + 카드 */}
      <section className="flex flex-col gap-3" aria-hidden>
        <div className="flex h-6 items-center"><div className={`${bar} h-4 w-36`} /></div>
        <div className={whiteCard}>
          {/* 카드 제목 18px×1.45 + 단계 배지 */}
          <div className="flex h-[26px] items-center gap-2.5">
            <div className={`${bar} h-5 flex-1`} />
            <div className={`${bar} h-6 w-14 shrink-0 rounded-lg`} />
          </div>
          {/* 설명 14px×1.6 */}
          <div className="flex h-[22px] items-center"><div className={`${bar} h-3.5 w-3/4`} /></div>
          {/* 진행 막대 + 12px 글자 */}
          <div className="flex h-[18px] items-center gap-3">
            <div className={`${bar} h-2 flex-1`} />
            <div className={`${bar} h-3 w-16 shrink-0`} />
          </div>
          {/* 버튼 줄: pt-1 + 버튼 44px */}
          <div className="flex justify-end pt-1">
            <div className={`${bar} h-11 w-[168px] rounded-xl`} />
          </div>
        </div>
      </section>
    </div>
  );
}
