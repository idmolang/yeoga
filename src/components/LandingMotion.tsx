"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { advanceScene, counterAt, sequenceTime } from "@/components/landingTimeline";

const clamp = (value: number) => Math.max(0, Math.min(1, value));

/** Keep the existing section markup inside a native sticky scroll stage. */
export function Motion({ as = "div", className = "", children, ...rest }: {
  as?: "div" | "section" | "footer";
  className?: string;
  children?: ReactNode;
  id?: string;
}) {
  const Tag = as;
  const content = <Tag data-m="in" className={className} {...rest}>{children}</Tag>;
  return as === "section" && className.split(" ").includes("fl-sec")
    ? <div className="fl-scroll-track"><div className="fl-scroll-stage">{content}</div></div>
    : content;
}

/** Native scrolling drives paused animations; no wheel/touch interception. */
export function Parallax({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let dispose = () => {};
    const failOpen = () => {
      dispose();
      root.classList.remove("fl-scroll-story");
      root.querySelectorAll<HTMLElement>(".fl-scroll-track, .fl-scroll-stage").forEach(el => el.removeAttribute("style"));
      root.getAnimations({ subtree: true }).forEach(animation => {
        if (Number.isFinite(animation.effect?.getComputedTiming().endTime)) animation.cancel();
      });
      root.querySelectorAll<HTMLElement>("[data-count-to]").forEach(el => { el.textContent = `${el.dataset.countTo}${el.dataset.countSuffix ?? ""}`; });
    };
    const setup = () => {
      dispose();
      if (preference.matches || !Element.prototype.animate) return;
      root.classList.add("fl-scroll-story");
      const scenes = Array.from(root.querySelectorAll<HTMLElement>(".fl-scroll-track")).map(track => {
        const stage = track.firstElementChild as HTMLElement;
        const section = stage.firstElementChild as HTMLElement;
        return { track, stage, section, start: 0, distance: 1, pan: 0, played: 0, duration: 1000,
          counters: Array.from(section.querySelectorAll<HTMLElement>("[data-count-to]")),
          animations: [] as { animation: Animation; target: HTMLElement; entrance: boolean; end: number; top: number; order: number }[] };
      });
      let frame = 0;
      let snapTimer = 0;
      let previousY = window.scrollY;
      let direction = 1;
      let snapping = false;
      let snapRelease = 0;
      const measure = () => {
        const viewport = window.innerHeight;
        for (const scene of scenes) {
          scene.pan = Math.max(0, scene.section.offsetHeight - viewport);
          scene.distance = scene.section.classList.contains("fl-hero-sec")
            ? Math.max(1, scene.pan)
            : Math.max(viewport * 1.15, scene.pan + viewport * .85);
          scene.track.style.height = `${viewport + scene.distance}px`;
          scene.stage.style.height = `${viewport}px`;
          scene.stage.style.background = getComputedStyle(scene.section).background;
          scene.animations.forEach(item => {
            item.top = item.target.getBoundingClientRect().top - scene.section.getBoundingClientRect().top;
          });
        }
        scenes.forEach(scene => { scene.start = scene.track.getBoundingClientRect().top + window.scrollY; });
      };
      for (const scene of scenes) {
        // Preserve every existing sequence/keyframe. Only its clock changes.
        for (const animation of scene.section.getAnimations({ subtree: true })) {
          const effect = animation.effect as KeyframeEffect | null;
          const target = effect?.target;
          if (!(target instanceof HTMLElement)) continue;
          const timing = effect!.getComputedTiming();
          if (!Number.isFinite(timing.endTime)) continue; // ambient decoration keeps its existing motion
          animation.pause();
          scene.duration = Math.max(scene.duration, Number(timing.endTime));
          scene.animations.push({ animation, target, entrance: false, end: Number(timing.endTime), top: 0, order: 0 });
        }
        for (const counter of scene.counters) {
          scene.duration = Math.max(scene.duration, (Number(counter.dataset.countDelay) + Number(counter.dataset.countDuration)) * 1000);
        }
        for (const target of scene.section.querySelectorAll<HTMLElement>(".m")) {
          if (target.matches("h1, h2, .fl-nav") || target.querySelector("h1, h2")) continue;
          const final = getComputedStyle(target).transform;
          const base = final === "none" ? "" : final;
          const from = target.classList.contains("m-left") ? "translateX(-48px)" : target.classList.contains("m-right") ? "translateX(48px)" : target.classList.contains("m-pop") ? "scale(.82) translateY(14px)" : target.classList.contains("m-fade") ? "" : "translateY(32px)";
          const animation = target.animate([{ opacity: 0, transform: `${from} ${base}`.trim() || "none" }, { opacity: 1, transform: final }], { duration: 800, fill: "both", easing: "cubic-bezier(.16,1,.3,1)" });
          animation.pause();
          scene.animations.push({ animation, target, entrance: true, end: 800, top: 0, order: Number(getComputedStyle(target).getPropertyValue("--i")) || 0 });
        }
      }
      const update = () => {
        try {
        frame = 0;
        const y = window.scrollY;
        if (y !== previousY) direction = y > previousY ? 1 : -1;
        previousY = y;
        for (const scene of scenes) {
          const progress = clamp((y - scene.start) / scene.distance);
          scene.played = advanceScene(scene.played, progress);
          const time = sequenceTime(scene.played, scene.duration);
          scene.track.style.setProperty("--scene-pan", `${-scene.pan * progress}px`);
          scene.track.dataset.sequenceTime = time.toFixed(1);
          scene.track.dataset.progress = progress.toFixed(3);
          for (const item of scene.animations) {
            const localStart = scene.pan > 0 ? Math.max(0, (item.top - innerHeight * .65) / (scene.pan + innerHeight * .5)) : 0;
            const local = clamp((scene.played - localStart) / Math.max(.15, 1 - localStart));
            const order = item.order;
            const entranceProgress = scene.section.classList.contains("fl-hero-sec") ? Math.max(.45, local) : local;
            const focused = document.activeElement;
            if (focused instanceof HTMLElement && focused.matches(":focus-visible") && item.target.contains(focused)) {
              item.animation.currentTime = item.end;
              continue;
            }
            item.animation.currentTime = item.entrance
              ? clamp((entranceProgress - Math.min(order * .025, .2)) / .25) * item.end
              : time;
          }
          scene.counters.forEach(el => {
            el.textContent = `${counterAt(time, Number(el.dataset.countTo), Number(el.dataset.countDelay), Number(el.dataset.countDuration))}${el.dataset.countSuffix ?? ""}`;
          });
        }
        root.style.setProperty("--sy", String(Math.min(y, 2400)));
        } catch { failOpen(); }
      };
      const snap = () => {
        if (snapping) return;
        const y = window.scrollY;
        // Never snap inside an animation range: intermediate frames must remain
        // reachable. Only the gap between two sticky scenes snaps into place.
        for (let i = 0; i < scenes.length - 1; i++) {
          const end = scenes[i].start + scenes[i].distance;
          const next = scenes[i + 1].start;
          if (y > end + 2 && y < next - 2) {
            snapping = true;
            window.scrollTo({ top: direction > 0 ? next : end, behavior: "smooth" });
            snapRelease = window.setTimeout(() => { snapping = false; }, 900);
            break;
          }
        }
      };
      const onScroll = () => {
        if (!frame) frame = requestAnimationFrame(update);
        clearTimeout(snapTimer);
        snapTimer = window.setTimeout(snap, 160);
      };
      const onResize = () => { measure(); update(); };
      const onFocus = (event: FocusEvent) => {
        const target = event.target as HTMLElement;
        const scene = scenes.find(item => item.section.contains(target));
        if (!scene || !target.matches(":focus-visible")) return;
        // Keyboard navigation can always reach the actual controls.
        const offset = target.getBoundingClientRect().top - scene.section.getBoundingClientRect().top;
        const progress = scene.pan > 0 ? clamp((offset - innerHeight * .35) / scene.pan) : 1;
        window.scrollTo({ top: scene.start + scene.distance * progress, behavior: "instant" });
        update();
      };
      measure();
      update();
      const resize = new ResizeObserver(onResize);
      scenes.forEach(scene => resize.observe(scene.section));
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onResize);
      root.addEventListener("focusin", onFocus);
      dispose = () => {
        cancelAnimationFrame(frame);
        clearTimeout(snapTimer);
        clearTimeout(snapRelease);
        resize.disconnect();
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", onResize);
        root.removeEventListener("focusin", onFocus);
        scenes.forEach(scene => {
          scene.animations.forEach(item => item.animation.cancel());
          scene.track.removeAttribute("style");
          scene.stage.removeAttribute("style");
          delete scene.track.dataset.progress;
          delete scene.track.dataset.sequenceTime;
        });
        root.querySelectorAll<HTMLElement>("[data-count-to]").forEach(el => { el.textContent = `${el.dataset.countTo}${el.dataset.countSuffix ?? ""}`; });
        root.classList.remove("fl-scroll-story");
        root.style.removeProperty("--sy");
      };
    };
    const safelySetup = () => { try { setup(); } catch { failOpen(); } };
    safelySetup();
    preference.addEventListener("change", safelySetup);
    return () => { preference.removeEventListener("change", safelySetup); dispose(); };
  }, []);
  return <div ref={ref} className={className}>{children}</div>;
}

export function CountUp({ to, suffix = "", delay = 0, duration = .5 }: { to: number; suffix?: string; delay?: number; duration?: number }) {
  return <span data-count-to={to} data-count-suffix={suffix} data-count-delay={delay} data-count-duration={duration}>{to}{suffix}</span>;
}
