// 로그인 후 화면(Figma 남은 화면 v2) 공통 조각: 제목, 흰 카드, 버튼, 입력칸 모양
// .desk 안에서 --f-* 색 토큰을 쓴다 (AppShell 이 .desk 를 입힌다)

import Link from "next/link";

export function ScreenTitle({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="flex flex-col gap-1">
      <h1 className="text-[28px] font-bold leading-[1.4] tracking-[-0.02em] text-(--f-text)">{title}</h1>
      {sub && <p className="text-sm leading-[1.6] text-(--f-sub)">{sub}</p>}
    </div>
  );
}

export const whiteCard = "flex flex-col gap-3 rounded-2xl border border-(--f-line) bg-(--f-card) p-6";

const btnBase = "inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-5 text-[15px] font-bold leading-[1.4] transition disabled:opacity-30";
export const btnPrimary = `${btnBase} h-11 bg-(--f-brand) text-white hover:brightness-110 active:brightness-90`;
export const btnSecondary = `${btnBase} h-11 border border-(--f-line) bg-(--f-card) text-(--f-text) hover:bg-(--f-gray)`;
export const btnPrimaryL = `${btnBase} h-12 bg-(--f-brand) text-white hover:brightness-110 active:brightness-90`;
export const btnDanger = `${btnBase} h-11 bg-(--f-err) text-white hover:brightness-110`;

export function LinkButton({ href, children, variant = "primary", className = "" }: { href: string; children: React.ReactNode; variant?: "primary" | "secondary"; className?: string }) {
  return <Link href={href} className={`${variant === "primary" ? btnPrimary : btnSecondary} ${className}`}>{children}</Link>;
}

export const fieldLabel = "text-xs font-medium leading-normal text-(--f-sub)";
const fieldBox = "w-full rounded-xl border border-(--f-line) bg-(--f-card) px-4 text-[15px] text-(--f-text) outline-none transition placeholder:text-(--f-mute) focus:border-(--f-brand) focus:ring-2 focus:ring-(--f-brand-100) aria-[invalid=true]:border-(--f-err)";
export const fieldInput = `h-12 ${fieldBox}`;
/** 여러 줄 입력칸 (입력칸과 같은 모양) */
export const fieldArea = `py-3 leading-[1.6] ${fieldBox}`;
export const fieldHint = "text-xs leading-normal text-(--f-mute)";
