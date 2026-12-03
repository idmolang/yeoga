"use client";

// 로그인 후 화면 공통 틀(AppShell)이 페이지들과 주고받는 값: 내 여행 목록, 헤더 경로, 여행방 메뉴, 오른쪽 패널 자리

import { createContext, useContext } from "react";
import type { TripListItem } from "@/lib/db";

export interface TripNav {
  code: string;
  confirmed: boolean;
  view: string;
  setView: (v: string) => void;
}

export interface ShellHeader {
  crumbs: string[];
  chip?: string;
  chipSoon?: boolean;
}

export interface Shell {
  trips: TripListItem[] | null;
  refreshTrips: () => void;
  tripNav: TripNav | null;
  setTripNav: (n: TripNav | null) => void;
  header: ShellHeader | null;
  setHeader: (h: ShellHeader | null) => void;
  panelEl: HTMLElement | null;
}

export const ShellContext = createContext<Shell | null>(null);

export function useShell() {
  const s = useContext(ShellContext);
  if (!s) throw new Error("AppShell 안에서만 쓸 수 있어요.");
  return s;
}

/** 셸 밖(로그인 전 화면)에서도 깨지지 않도록 null 허용 */
export const useShellOptional = () => useContext(ShellContext);
