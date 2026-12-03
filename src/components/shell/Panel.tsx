"use client";

// 오른쪽 패널 (Figma "오른쪽 패널 틀" 61:3240): 남색 배경, 안쪽 여백 24, 모서리 20, 제목 줄 + 내용
// 페이지는 <ShellPanel> 로 내용을 보낸다. PC 에서는 셸의 오른쪽 자리에, inline 이면 좁은 화면에서 본문 아래에 보인다.

import { createPortal } from "react-dom";
import FigmaIcon, { type FigmaIconName } from "@/components/room/desk/FigmaIcon";
import { useShellOptional } from "@/components/shell/ShellContext";

export function PanelFrame({ title, desc, children, className = "" }: { title: string; desc?: string; children?: React.ReactNode; className?: string }) {
  return (
    <section className={`flex w-full flex-col gap-3 rounded-[20px] bg-(--f-navy) p-6 text-white lg:w-80 ${className}`}>
      <div className="flex flex-col gap-1 pb-1 leading-normal">
        <h2 className="text-base font-bold tracking-[-0.005em]">{title}</h2>
        {desc && <p className="text-xs text-(--f-panel-sub)">{desc}</p>}
      </div>
      {children && <div className="flex flex-col gap-3">{children}</div>}
    </section>
  );
}

/** 번호 + 제목 + 설명 한 줄 (패널 내용 / 단계 안내) */
export function PanelStep({ n, title, sub, done }: { n: number | string; title: string; sub?: string; done?: boolean }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl bg-(--f-panel-card) px-4 py-3.5">
      <span className={`flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-medium text-white ${done ? "bg-(--f-ok)" : "bg-(--f-brand)"}`}>{n}</span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-sm font-medium leading-[1.6]">{title}</span>
        {sub && <span className="text-xs leading-normal text-(--f-panel-sub)">{sub}</span>}
      </span>
    </div>
  );
}

/** 패널 안의 작은 안내 상자 */
export function PanelNote({ children }: { children: React.ReactNode }) {
  return <p className="rounded-2xl bg-(--f-panel-card) px-4 py-3.5 text-xs leading-[1.6] text-(--f-panel-sub)">{children}</p>;
}

export default function ShellPanel({ children, inline = false }: { children: React.ReactNode; inline?: boolean }) {
  const shell = useShellOptional();
  return (
    <>
      {shell?.panelEl && createPortal(children, shell.panelEl)}
      {inline && <div className="lg:hidden">{children}</div>}
    </>
  );
}

/** 아이콘 + 제목 + 설명 (패널 내용 / 모으는 정보·도움말 등) */
export function PanelInfo({ icon, title, sub }: { icon: FigmaIconName; title: string; sub?: string }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl bg-(--f-panel-card) px-4 py-3.5">
      <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-(--f-panel-line) text-white"><FigmaIcon name={icon} size={16} /></span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-sm font-medium leading-[1.6]">{title}</span>
        {sub && <span className="text-xs leading-normal text-(--f-panel-sub)">{sub}</span>}
      </span>
    </div>
  );
}
