"use client";

// 화면 너비가 1024px 이상인지 (방 화면 PC 레이아웃 전환 기준)

import { useSyncExternalStore } from "react";

const QUERY = "(min-width: 1024px)";

export function useDesktop() {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(QUERY);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
}
