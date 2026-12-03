// Figma "부품 / 아이콘"에서 내려받은 SVG(public/icons/figma/*.svg)를 그대로 쓰는 아이콘.
// 원본 SVG는 선 색이 고정이라 CSS mask 로 입혀서 글자색(currentColor)을 따라가게 한다.

export type FigmaIconName =
  | "jori" | "eungdap" | "todo" | "schedule" | "budget" | "packing" | "settle" | "booking" | "me" | "logout" | "trip"
  | "lock" | "copy" | "check" | "plus" | "clock" | "plane" | "delete" | "right" | "down" | "again" | "close" | "all";

export default function FigmaIcon({ name, size = 20, className = "" }: { name: FigmaIconName; size?: number; className?: string }) {
  const mask = `url(/icons/figma/${name}.svg) center / contain no-repeat`;
  return (
    <span
      aria-hidden
      className={`inline-block shrink-0 bg-current ${className}`}
      style={{ width: size, height: size, WebkitMask: mask, mask }}
    />
  );
}
