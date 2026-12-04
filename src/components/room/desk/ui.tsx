"use client";

// 방 화면 공통 조각 (페이지 제목, 카드 상자, 표, 체크 칸, 추가 버튼)

import FigmaIcon from "@/components/room/desk/FigmaIcon";

export const cardBox = "rounded-2xl border border-(--f-line) bg-(--f-card) p-4 lg:p-6";

/** 표를 담는 카드 (Figma 할 일 표 등): 안쪽 좌우 24, 위아래 8 */
export const tableCard = "rounded-2xl border border-(--f-line) bg-(--f-card) px-4 py-2 lg:px-6";
export const tableHead = "hidden items-center gap-3 py-2.5 text-xs font-medium text-(--f-mute) lg:flex";
export const tableRow = "mt-2 flex flex-col items-stretch gap-1.5 rounded-xl border border-(--f-line) bg-(--f-bg) p-3.5 text-sm lg:mt-0 lg:flex-row lg:items-center lg:gap-3 lg:rounded-none lg:border-0 lg:border-t lg:bg-transparent lg:p-0 lg:py-[13px]";

export const cardHead = (title: string, note?: string) => (
  <div className="flex items-center gap-3 leading-normal">
    <h3 className="flex-1 text-base font-bold">{title}</h3>
    {note && <p className="text-xs text-(--f-mute)">{note}</p>}
  </div>
);

export function PageTitle({ title, sub, action }: { title: string; sub?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end gap-x-4 gap-y-3">
      <div className="min-w-0 flex-1 basis-48 space-y-1">
        <h2 className="text-[22px] lg:text-[28px] font-bold leading-[1.4] tracking-[-0.02em]">{title}</h2>
        {sub && <p className="text-sm text-(--f-sub)">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

/** 제목 줄의 파란 추가 버튼 */
export function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-(--f-brand) px-5 text-[15px] font-bold text-white transition hover:brightness-110 active:brightness-90">
      <FigmaIcon name="plus" size={18} />
      {label}
    </button>
  );
}

/** id 가 붙은 추가 입력칸(<details>)을 열고, 화면 가운데로 스크롤한 뒤 첫 입력칸에 커서를 둔다 */
export function openAdd(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  if (el instanceof HTMLDetailsElement) el.open = true;
  el.scrollIntoView({ behavior: "smooth", block: "center" });
  setTimeout(() => el.querySelector<HTMLElement>("input:not([type=radio]):not([type=checkbox]), select, textarea")?.focus({ preventScroll: true }), 250);
}

/** 22px 체크 칸 (켜짐: 파란 칸 + 흰 체크) */
export function CheckBox({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
  return (
    <label className="relative inline-flex size-[22px] shrink-0 cursor-pointer">
      <input type="checkbox" className="peer sr-only" checked={checked} onChange={onChange} aria-label={label} />
      <span className="absolute inset-0 rounded-md border-[1.5px] border-(--f-line) transition-colors peer-checked:border-(--f-brand) peer-checked:bg-(--f-brand) peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-(--f-brand)" />
      <FigmaIcon name="check" size={14} className="invisible absolute left-1 top-1 text-white peer-checked:visible" />
    </label>
  );
}

export function TrashButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} className="flex size-8 shrink-0 items-center justify-center rounded-lg text-(--f-mute) transition-colors hover:bg-(--f-gray) hover:text-(--f-err)">
      <FigmaIcon name="delete" size={16} />
    </button>
  );
}

/** 시트 날짜 "12월 19일(금)" (공백 없이) */
export const tight = (s: string) => s.replace(" (", "(");
