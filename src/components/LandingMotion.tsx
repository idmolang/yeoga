"use client";

// 랜딩 스크롤·등장 애니메이션 도구.
// - Motion: 섹션(또는 장면)이 화면에 들어오면 data-m 이 "hide" → "in" 으로 바뀐다(한 번만). 모든 등장 효과는 이 값을 CSS 가 읽어 재생한다.
// - 숨김은 <html class="js-anim"> 일 때만 적용된다(globals.css). 그래서 스크립트가 실패하거나 꺼져 있으면 내용은 처음부터 다 보인다.
//   js-anim 은 Landing 의 인라인 스크립트(첫 방문)와 Motion 의 layout effect(화면 전환)가 붙이고, 하이드레이션이 끝나면 m-ready 를 붙인다.
//   m-ready 가 5초 안에 안 붙으면(번들 로드 실패) CSS 가 숨긴 요소를 강제로 보여 준다.
// - Parallax: 스크롤 양을 --sy 로 넘겨 배경 장식을 살짝 다른 속도로 움직인다. 화면을 떠나면 js-anim 도 걷는다.
// - CountUp: 값이 0에서 목표값까지 올라간다. 마크업에는 처음부터 최종 값이 들어 있어 스크립트가 실패해도 그대로 보인다.

import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";

type MState = "hide" | "in";
const MotionState = createContext<MState>("in");

const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function Motion({ as = "div", className = "", threshold = 0.2, children, ...rest }: {
  as?: "div" | "section" | "footer";
  className?: string;
  threshold?: number;
  children?: ReactNode;
  id?: string;
}) {
  const ref = useRef<HTMLElement>(null);
  const [state, setState] = useState<MState>("hide");

  useLayoutEffect(() => { document.documentElement.classList.add("js-anim"); }, []);
  useEffect(() => {
    document.documentElement.classList.add("m-ready");
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") { const t = window.setTimeout(() => setState("in"), 0); return () => window.clearTimeout(t); }
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { setState("in"); io.disconnect(); }
    }, { threshold, rootMargin: "0px 0px -6% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);

  const Tag = as as "div";
  return <MotionState.Provider value={state}><Tag ref={ref as never} data-m={state} className={className} {...rest}>{children}</Tag></MotionState.Provider>;
}

export function Parallax({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    const html = document.documentElement;
    if (!el) return;
    let raf = 0;
    const update = () => { raf = 0; el.style.setProperty("--sy", String(Math.min(window.scrollY, 2400))); };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    if (!reduced()) { update(); window.addEventListener("scroll", onScroll, { passive: true }); }
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
      html.classList.remove("js-anim", "m-ready");
    };
  }, []);
  return <div ref={ref} className={className}>{children}</div>;
}

/** 0 → to 로 올라가는 숫자. 가장 가까운 Motion 이 "in" 이 된 뒤 delay(초) 지나서 시작한다. */
export function CountUp({ to, suffix = "", delay = 0, duration = 0.5 }: { to: number; suffix?: string; delay?: number; duration?: number }) {
  const state = useContext(MotionState);
  const ref = useRef<HTMLSpanElement>(null);
  const armed = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || reduced()) return;
    if (state === "hide") { el.textContent = `0${suffix}`; armed.current = true; return; }
    if (!armed.current) return; // 처음부터 "in" 이면(이미 보이던 화면) 그대로 둔다
    let raf = 0;
    const t0 = performance.now() + delay * 1000;
    const tick = (now: number) => {
      const p = Math.min(Math.max((now - t0) / (duration * 1000), 0), 1);
      el.textContent = `${Math.round(to * (1 - (1 - p) ** 3))}${suffix}`;
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); el.textContent = `${to}${suffix}`; };
  }, [state, to, suffix, delay, duration]);

  return <span ref={ref}>{to}{suffix}</span>;
}
