// AI 추천 배지: 추천이 확정 사실로 보이지 않게 모든 AI 결과 옆에 붙인다 (Figma 배지 규칙)

export default function AiBadge({ children = "AI 추천" }: { children?: string }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-(--f-brand-50) px-2 py-[3px] text-xs font-medium text-(--f-brand)">
      <svg viewBox="0 0 16 16" className="size-3.5" fill="currentColor" aria-hidden>
        <path d="M8 1l1.6 4.4L14 7l-4.4 1.6L8 13l-1.6-4.4L2 7l4.4-1.6L8 1Z" />
      </svg>
      {children}
    </span>
  );
}

export function DotLoader() {
  return (
    <span className="dot-loader" role="status" aria-label="불러오는 중">
      <i />
      <i />
      <i />
    </span>
  );
}

export function AiNotice({ children }: { children: string }) {
  return (
    <p className="flex items-center gap-2 rounded-xl bg-(--f-brand-50) px-3 py-2.5 text-sm text-(--f-brand)">
      <svg viewBox="0 0 16 16" className="size-[18px] shrink-0" fill="currentColor" aria-hidden>
        <path d="M8 1l1.6 4.4L14 7l-4.4 1.6L8 13l-1.6-4.4L2 7l4.4-1.6L8 1Z" />
      </svg>
      {children}
    </p>
  );
}
