// PC 방 화면 공통 조각 (페이지 제목, 카드 상자, 카드 머리)

export const cardBox = "rounded-2xl border border-(--f-line) bg-(--f-card) p-6";

export const cardHead = (title: string, note?: string) => (
  <div className="flex items-center gap-3 leading-normal">
    <h3 className="flex-1 text-base font-bold">{title}</h3>
    {note && <p className="text-xs text-(--f-mute)">{note}</p>}
  </div>
);

export function PageTitle({ title, sub, action }: { title: string; sub?: string; action?: React.ReactNode }) {
  return (
    <div className="flex items-end gap-4">
      <div className="min-w-0 flex-1 space-y-1">
        <h2 className="text-[28px] font-bold leading-[1.4] tracking-[-0.02em]">{title}</h2>
        {sub && <p className="text-sm text-(--f-sub)">{sub}</p>}
      </div>
      {action}
    </div>
  );
}
