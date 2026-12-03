// 가운데 안내 화면 (여행을 찾을 수 없음 · 방 불러오는 중 · 방 불러오기 오류): 가로 440 안에 아이콘·제목·설명·버튼

import FigmaIcon, { type FigmaIconName } from "@/components/room/desk/FigmaIcon";

export default function StateNotice({ icon, title, desc, children, loading }: { icon?: FigmaIconName; title: string; desc?: string; children?: React.ReactNode; loading?: boolean }) {
  return (
    <div className="flex w-full justify-center py-10 lg:py-16">
      <div className="flex w-full max-w-[440px] flex-col items-center gap-3 text-center" role={loading ? "status" : undefined}>
        {loading && (
          <span className="flex h-2.5 items-center gap-2" aria-hidden>
            {[0, 1, 2].map((i) => (
              <span key={i} className="size-2.5 animate-bounce rounded-full bg-(--f-brand)" style={{ animationDelay: `${i * 0.15}s` }} />
            ))}
          </span>
        )}
        {icon && (
          <span className="flex size-16 items-center justify-center rounded-full bg-(--f-brand-50) text-(--f-brand)">
            <FigmaIcon name={icon} size={30} />
          </span>
        )}
        <h1 className="text-lg font-bold leading-[1.45] tracking-[-0.005em]">{title}</h1>
        {desc && <p className="text-sm leading-[1.6] text-(--f-sub)">{desc}</p>}
        {children && <div className="flex flex-wrap justify-center gap-2 pt-1">{children}</div>}
      </div>
    </div>
  );
}
