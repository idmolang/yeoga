"use client";

// 페이지가 경로 헤더("여가 / …")를 직접 정할 때 쓴다. 안 쓰면 주소로 정한다.

import { useEffect } from "react";
import { useShellOptional, type ShellHeader } from "@/components/shell/ShellContext";

export default function SetHeader({ crumbs, chip, chipSoon }: ShellHeader) {
  const shell = useShellOptional();
  const setHeader = shell?.setHeader;
  const key = JSON.stringify(crumbs);
  useEffect(() => {
    setHeader?.({ crumbs: JSON.parse(key) as string[], chip, chipSoon });
    return () => setHeader?.(null);
  }, [setHeader, key, chip, chipSoon]);
  return null;
}
