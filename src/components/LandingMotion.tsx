"use client";
/* eslint-disable @next/next/no-img-element */

// 랜딩 스크롤 애니메이션.
// - Motion: 섹션이 화면에 들어오면 자식 중 .m 요소가 --i 순서대로 차례로 나타난다(한 번만).
//   서버 HTML은 data-m="hide"(숨김)로 시작하고, JS 가 켜지면 보일 때 "in" 으로 바뀐다.
//   JS 가 꺼져 있으면 <noscript> 규칙(Landing)이, 움직임 줄이기 설정은 globals.css 가 처리한다.
// - Parallax: 스크롤 양을 --sy 로 넘겨 배경 장식과 떠 있는 카드를 살짝 다른 속도로 움직인다.
// - Stories: 사용자 이야기 카드를 화살표로 한 칸씩 넘긴다.

import { useEffect, useRef, useState, type ReactNode } from "react";
import { mi } from "@/components/motionUtil";

export function Motion({ as = "div", className = "", threshold = 0.2, children, ...rest }: {
  as?: "div" | "section" | "footer";
  className?: string;
  threshold?: number;
  children?: ReactNode;
  id?: string;
}) {
  const ref = useRef<HTMLElement>(null);
  const [state, setState] = useState<"hide" | "in">("hide");

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") { const t = window.setTimeout(() => setState("in"), 0); return () => window.clearTimeout(t); }
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { setState("in"); io.disconnect(); }
    }, { threshold, rootMargin: "0px 0px -6% 0px" });
    io.observe(el);
    const failsafe = window.setTimeout(() => setState("in"), 4000); // 관찰자가 응답하지 않아도 4초 뒤에는 보이게
    return () => { io.disconnect(); window.clearTimeout(failsafe); };
  }, [threshold]);

  const Tag = as as "div";
  return <Tag ref={ref as never} data-m={state} className={className} {...rest}>{children}</Tag>;
}

export function Parallax({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const update = () => { raf = 0; el.style.setProperty("--sy", String(Math.min(window.scrollY, 2400))); };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { window.removeEventListener("scroll", onScroll); if (raf) cancelAnimationFrame(raf); };
  }, []);
  return <div ref={ref} className={className}>{children}</div>;
}

export function Stories({ head, items }: { head: ReactNode; items: ReactNode[] }) {
  const [offset, setOffset] = useState(0);
  const n = items.length;
  const go = (d: number) => setOffset((o) => (o + d + n) % n);
  const shown = items.map((_, i) => items[(i + offset) % n]);
  return <>
    <div className="fl-s5-head m" style={mi(0)}>
      {head}
      <div className="fl-arrows">
        <button type="button" className="fl-arrow" onClick={() => go(-1)} aria-label="이전 이야기"><img src="/landing/i_arrow_left22.svg" alt="" /></button>
        <button type="button" className="fl-arrow on" onClick={() => go(1)} aria-label="다음 이야기"><img src="/landing/i_arrow_right22.svg" alt="" /></button>
      </div>
    </div>
    <div className="fl-story-grid" key={offset} data-shift={offset ? "" : undefined}>{shown}</div>
  </>;
}
