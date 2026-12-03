// 여가 로고 (Figma 랜딩 37:16 의 "image 1" = public/landing/logo.png 와 같은 파일).
// 원본 PNG 는 여백이 넓어서, 글자 모양에 맞춰 잘라 높이(height)에 맞게 보여 준다.

import Link from "next/link";

const INK = { x: 455, y: 157, w: 1280, h: 436, full: { w: 2149, h: 732 } };

export default function Logo({ height = 28, href = "/", className = "", onClick }: { height?: number; href?: string | null; className?: string; onClick?: () => void }) {
  const s = height / INK.h;
  const mark = (
    <span className={`relative block shrink-0 overflow-hidden ${className}`} style={{ width: INK.w * s, height }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- 고정 로고 파일 */}
      <img src="/landing/logo.png" alt="여가" className="absolute max-w-none" style={{ width: INK.full.w * s, height: INK.full.h * s, left: -INK.x * s, top: -INK.y * s }} />
    </span>
  );
  return href ? <Link href={href} onClick={onClick} aria-label="여가 홈" className="inline-flex shrink-0">{mark}</Link> : mark;
}
