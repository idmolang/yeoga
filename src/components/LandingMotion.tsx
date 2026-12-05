"use client";

// 랜딩 스크롤 연출 엔진 (GSAP ScrollTrigger).
// - 섹션마다 화면(stage)에 고정(pin)하고, 고정 구간 안에서 스크롤한 만큼 시간표(애니메이션 시계)를 되감기까지 포함해 진행한다.
// - 섹션 사이는 휠을 멈추면 다음/이전 섹션이 화면에 딱 맞게 스냅한다.
// - 기존 CSS keyframes·.m 등장 효과는 그대로 두고 "재생 시계"만 스크롤에 연결한다. 움직이는 속성은 transform·opacity 뿐.
// - 1024px 미만 · 움직임 줄이기에서는 아무것도 하지 않아 일반 스크롤로 모든 내용이 처음부터 보인다. 실패하면 되돌려 보이게 한다.
import { useLayoutEffect, useRef, type ReactNode } from "react";
import type { ScrollTrigger as ScrollTriggerType } from "gsap/ScrollTrigger";
import { counterAt } from "@/components/landingTimeline";

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const ENTER = 800; // 등장 효과 한 번의 길이(ms)

/** 섹션을 화면 높이의 stage 로 감싼다. (고정·스냅은 Parallax 가 stage 단위로 건다) */
export function Motion({ as = "div", className = "", children, ...rest }: {
  as?: "div" | "section" | "footer";
  className?: string;
  children?: ReactNode;
  id?: string;
}) {
  const Tag = as;
  const content = <Tag data-m="in" className={className} {...rest}>{children}</Tag>;
  const names = className.split(" ");
  // 사용자 이야기(fl-s5)부터 아래는 일반 스크롤: 고정·스냅·스크롤 연동 없이 계속 움직이는 효과만 쓴다
  return as === "section" && names.includes("fl-sec") && !names.includes("fl-s5") && !names.includes("fl-s6")
    ? <div className="fl-scroll-stage">{content}</div>
    : content;
}

// 섹션별 시간표: stag = 등장 요소 사이 간격(ms), pps = 시간표 1초당 스크롤 px (작을수록 빨리 넘어감)
const SCENES: Record<string, { stag: number; pps: number }> = {
  "fl-s1": { stag: 450, pps: 400 },
  "fl-s2": { stag: 300, pps: 330 },
  "fl-s3": { stag: 300, pps: 150 },
  "fl-s4": { stag: 450, pps: 400 },
};

type Item = { animation: Animation; delay: number; length: number; css: boolean };

// 스크롤 연출을 켜는 조건. 이 조건일 때만 GSAP(약 46KB gzip)을 받는다 → 휴대폰·좁은 화면·움직임 줄이기에서는 받지 않는다.
const QUERY = "(min-width: 1024px) and (prefers-reduced-motion: no-preference)";
type Gsap = typeof import("gsap").gsap;
type Engine = { gsap: Gsap; ScrollTrigger: typeof ScrollTriggerType };

let engine: Promise<Engine> | null = null;
function loadEngine() {
  engine ??= Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(([g, st]) => ({ gsap: g.gsap, ScrollTrigger: st.ScrollTrigger }));
  return engine;
}
// 넓은 화면이면 이 파일이 실행되자마자(화면 연결 전) 받기 시작해 예전과 같은 시점에 준비되게 한다
if (typeof window !== "undefined" && window.matchMedia?.(QUERY).matches) loadEngine().catch(() => { engine = null; });

export function Parallax({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    const mq = window.matchMedia(QUERY);
    let cleanup: (() => void) | null = null;
    let cancelled = false;
    let started = false;
    const start = () => {
      if (started || !mq.matches) return;
      started = true;
      mq.removeEventListener("change", start);
      loadEngine()
        .then(({ gsap, ScrollTrigger }) => { if (!cancelled) cleanup = setup(root, gsap, ScrollTrigger); })
        .catch(() => { engine = null; }); // 받지 못하면 연출 없이 모든 내용이 보이는 상태 그대로
    };
    start();
    if (!started) mq.addEventListener("change", start); // 좁게 열었다가 넓히면 그때 받는다
    return () => { cancelled = true; mq.removeEventListener("change", start); cleanup?.(); };
  }, []);
  return <div ref={ref} className={className}>{children}</div>;
}

/** 예전 useLayoutEffect 본문 그대로 (gsap·ScrollTrigger 를 인자로 받는 것만 다르다). 되돌리기 함수를 돌려준다 */
function setup(root: HTMLDivElement, gsap: Gsap, ScrollTrigger: typeof ScrollTriggerType) {
  {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();
    const failOpen = () => { try { mm.revert(); } catch { /* 이미 되돌려짐 */ } };

    mm.add(QUERY, () => {
      if (!Element.prototype.animate) return;
      root.classList.add("fl-scroll-story");
      const owned: Animation[] = []; // 우리가 만든 WAAPI 애니메이션(되돌릴 때 취소)
      const scenes: HTMLElement[] = [];
      const counters = Array.from(root.querySelectorAll<HTMLElement>("[data-count-to]"));
      const pinned: { st: ScrollTrigger; stage: HTMLElement }[] = [];
      const points: { start: number; end: number }[] = [];
      const late: (() => void)[] = [];

      const stages = Array.from(root.querySelectorAll<HTMLElement>(".fl-scroll-stage"));
      for (const stage of stages) {
        const section = stage.firstElementChild as HTMLElement;
        const key = Object.keys(SCENES).find((k) => section.classList.contains(k));
        const cfg = key ? SCENES[key] : null; // null = 고정 시간표 없음(첫 화면·사용자 이야기·마지막 화면)
        const hero = section.classList.contains("fl-hero-sec");

        // 1) 등장 요소(.m)를 모은다. 제목·부제·CTA 는 intro(섹션이 다가오는 동안), 나머지는 stage(고정 구간)에서 재생한다.
        const targets = Array.from(section.querySelectorAll<HTMLElement>(".m"));
        const orders = targets.map((t) => Number(getComputedStyle(t).getPropertyValue("--i")) || 0);
        const isIntro = (t: HTMLElement) => !cfg || t.matches("h1, h2, .fl-nav, .m-keep") || !!t.querySelector("h1, h2");
        const mk = (t: HTMLElement, from: string, delay: number, length: number): Item => {
          const final = getComputedStyle(t).transform;
          const base = final === "none" ? "" : final;
          const a = t.animate([{ opacity: 0, transform: `${from} ${base}`.trim() || "none" }, { opacity: 1, transform: final }], { duration: length, fill: "both", easing: "cubic-bezier(.16,1,.3,1)" });
          a.pause(); owned.push(a);
          return { animation: a, delay, length, css: false };
        };
        const offset = section.classList.contains("fl-s4") ? 160 : 48;
        const fromOf = (t: HTMLElement) => t.classList.contains("m-left") ? `translateX(-${offset}px)` : t.classList.contains("m-right") ? `translateX(${offset}px)` : t.classList.contains("m-pop") ? "scale(.82) translateY(14px)" : t.classList.contains("m-fade") ? "" : "translateY(32px)";
        const introIdx = targets.map((t, k) => (isIntro(t) ? k : -1)).filter((k) => k >= 0);
        const stageIdx = targets.map((t, k) => (!isIntro(t) ? k : -1)).filter((k) => k >= 0);
        const minOf = (idx: number[]) => Math.min(...idx.map((k) => orders[k]));

        const intro: Item[] = [];
        const stageItems: Item[] = [];
        if (hero) {
          // 첫 화면: 고정 없이 열리자마자 바로 등장
          for (const k of introIdx) { const it = mk(targets[k], fromOf(targets[k]), orders[k] * 90, ENTER); it.animation.play(); }
        } else {
          for (const k of introIdx) intro.push(mk(targets[k], fromOf(targets[k]), (orders[k] - minOf(introIdx)) * 120, ENTER));
          if (cfg) for (const k of stageIdx) stageItems.push(mk(targets[k], fromOf(targets[k]), (orders[k] - minOf(stageIdx)) * cfg.stag, ENTER));
        }
        const introTotal = Math.max(1, ...intro.map((i) => i.delay + i.length));

        // 2) 기존 CSS 시퀀스(핀·채팅·채우기 등)의 시계를 가져온다. 끝이 있는 것만(끝없이 도는 장식은 그대로 둔다)
        //    pin 이 stage 를 pin-spacer 로 옮기면 CSS 애니메이션이 새로 만들어지므로, 모든 pin 을 만든 뒤(late)에 모은다.
        scenes.push(section);
        const sceneCounters = counters.filter((c) => section.contains(c));
        let duration = 1;
        let cssEnd = 0;
        const calc = () => {
          duration = Math.max(
            1,
            cssEnd,
            ...stageItems.map((i) => i.delay + i.length),
            ...sceneCounters.map((c) => (Number(c.dataset.countDelay) + Number(c.dataset.countDuration)) * 1000),
          );
        };
        calc();
        // 현재 살아 있는 CSS 시퀀스를 매번 다시 조회한다(refresh 때 새로 만들어질 수 있다)
        const cssNow = () => cfg ? section.getAnimations({ subtree: true }).filter((a) => !owned.includes(a) && Number.isFinite(a.effect?.getComputedTiming().endTime)) : [];
        if (cfg) late.push(() => { cssEnd = Math.max(0, ...cssNow().map((a) => Number(a.effect!.getComputedTiming().endTime))); calc(); });

        // 3) stage(화면 높이)보다 섹션이 길면 고정 구간 동안 위로 천천히 밀어 올려 끝까지 보여 준다
        const pan = () => Math.max(0, section.offsetHeight - stage.clientHeight);
        const apply = (p: number) => {
          const time = p * duration;
          for (const it of stageItems) it.animation.currentTime = clamp((time - it.delay) / it.length) * it.length;
          for (const a of cssNow()) { if (a.playState === "running" || a.playState === "finished") a.pause(); a.currentTime = time; }
          for (const c of sceneCounters) c.textContent = `${counterAt(time, Number(c.dataset.countTo), Number(c.dataset.countDelay), Number(c.dataset.countDuration))}${c.dataset.countSuffix ?? ""}`;
          section.style.translate = `0 ${-pan() * p}px`;
        };
        const distance = () => (cfg ? Math.max(360, (duration / 1000) * cfg.pps) : 0) + pan();

        if (intro.length && !hero) {
          const setIntro = (p: number) => { for (const it of intro) it.animation.currentTime = clamp((p * introTotal - it.delay) / it.length) * it.length; };
          ScrollTrigger.create({ trigger: stage, start: "top 88%", end: "top 12%", onUpdate: (s) => setIntro(s.progress), onRefresh: (s) => setIntro(s.progress) });
        }
        const st = ScrollTrigger.create({
          trigger: stage, start: "top top",
          end: () => (distance() > 0 ? `+=${distance()}` : "top top-=1"),
          pin: stage, pinSpacing: true, anticipatePin: 1, invalidateOnRefresh: true,
          onUpdate: (s) => apply(s.progress), onRefresh: (s) => apply(s.progress),
        });
        pinned.push({ st, stage });
      }
      late.forEach((f) => f());
      ScrollTrigger.refresh();
      const sc = pinned.map((p) => p.st);

      // 휠을 멈추면 가장 가까운 섹션 경계(시작/끝)로 맞춘다. 고정 구간 안에서는 건드리지 않아 중간 장면을 볼 수 있다
      ScrollTrigger.create({
        start: 0, end: "max",
        snap: {
          delay: 0.12, duration: { min: 0.25, max: 0.7 }, ease: "power2.inOut",
          snapTo: (raw, self) => {
            const max = ScrollTrigger.maxScroll(window);
            const y = raw * max;
            points.length = 0;
            for (const s of sc) points.push({ start: s.start, end: s.end });
            if (points.some((p) => y > p.start + 1 && y < p.end - 1)) return raw;
            const last = Math.max(...points.map((p) => p.end));
            if (y > last + 1) return raw; // 방장은 PC로 이후는 일반 스크롤
            const marks = points.flatMap((p) => [p.start, p.end]).sort((a, b) => a - b);
            const next = self?.direction !== -1 ? marks.find((m) => m >= y - 1) : [...marks].reverse().find((m) => m <= y + 1);
            return max > 0 ? Math.max(0, Math.min(max, next ?? y)) / max : raw;
          },
        },
      });
      ScrollTrigger.create({ start: 0, end: "max", onUpdate: (s) => root.style.setProperty("--sy", String(Math.min(s.scroll(), 2400))) });

      // 키보드로 숨은 요소에 포커스가 가면 그 장면을 끝까지 보여 준다
      const onFocus = (e: FocusEvent) => {
        const target = e.target as HTMLElement;
        if (!target.matches(":focus-visible")) return;
        const hit = pinned.find((p) => p.stage.contains(target));
        if (hit && hit.st.end > hit.st.start) window.scrollTo({ top: hit.st.end, behavior: "instant" });
      };
      root.addEventListener("focusin", onFocus);
      const refresh = () => ScrollTrigger.refresh();
      window.addEventListener("load", refresh);
      document.fonts?.ready.then(refresh).catch(() => {});

      return () => {
        root.removeEventListener("focusin", onFocus);
        window.removeEventListener("load", refresh);
        owned.forEach((a) => a.cancel());
        scenes.forEach((sec) => sec.getAnimations({ subtree: true }).forEach((a) => { if (a.playState === "paused" && Number.isFinite(a.effect?.getComputedTiming().endTime)) { try { a.finish(); } catch { a.cancel(); } } }));
        counters.forEach((c) => { c.textContent = `${c.dataset.countTo}${c.dataset.countSuffix ?? ""}`; });
        root.querySelectorAll<HTMLElement>(".fl-scroll-stage > section").forEach((s) => { s.style.translate = ""; });
        root.classList.remove("fl-scroll-story");
        root.style.removeProperty("--sy");
      };
    });

    // 오류가 나면 되돌려서 내용이 숨겨진 채 남지 않게 한다
    const onError = () => failOpen();
    window.addEventListener("error", onError, { once: true });
    return () => { window.removeEventListener("error", onError); mm.revert(); };
  }
}

export function CountUp({ to, suffix = "", delay = 0, duration = .5 }: { to: number; suffix?: string; delay?: number; duration?: number }) {
  return <span data-count-to={to} data-count-suffix={suffix} data-count-delay={delay} data-count-duration={duration}>{to}{suffix}</span>;
}
