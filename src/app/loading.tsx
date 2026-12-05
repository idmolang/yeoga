// 화면 내용을 받는 동안 보이는 자리 표시 (layout 의 메뉴바·헤더는 먼저 그려지고, 이 부분만 내용으로 바뀐다)

import { whiteCard } from "@/components/shell/ui";

const bar = "rounded-md bg-(--f-gray) motion-safe:animate-pulse";

export default function Loading() {
  return (
    <div className="flex max-w-[640px] flex-col gap-6" aria-busy="true">
      <p className="sr-only" role="status">불러오는 중이에요</p>
      <div className="flex flex-col gap-2" aria-hidden>
        <div className={`${bar} h-7 w-40`} />
        <div className={`${bar} h-4 w-64`} />
      </div>
      {[0, 1].map((i) => (
        <div key={i} className={whiteCard} aria-hidden>
          <div className={`${bar} h-5 w-1/2`} />
          <div className={`${bar} h-4 w-3/4`} />
          <div className={`${bar} h-2 w-full`} />
        </div>
      ))}
    </div>
  );
}
