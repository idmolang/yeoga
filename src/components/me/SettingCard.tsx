// 내 정보 설정 카드 (Figma 설정 카드): 제목 + 설명 + 내용, 아래 줄에 안내 문구와 버튼

export default function SettingCard({ title, desc, children, footer }: { title: string; desc?: string; children?: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-(--f-line) bg-(--f-card)">
      <div className="flex flex-col gap-3 p-6">
        <div className="flex flex-col gap-1">
          <h2 className="text-base font-bold leading-normal tracking-[-0.005em]">{title}</h2>
          {desc && <p className="text-sm leading-[1.6] text-(--f-sub)">{desc}</p>}
        </div>
        {children}
      </div>
      {footer && <div className="flex items-center justify-end gap-3 border-t border-(--f-line) px-6 py-3.5">{footer}</div>}
    </section>
  );
}
