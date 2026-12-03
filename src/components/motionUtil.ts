// 서버·클라이언트 어디서든 쓰는 작은 도우미: 스크롤 등장 순서(--i)를 style 로 만든다. 예) <div className="m" style={mi(2)}>
import type { CSSProperties } from "react";

export const mi = (i: number) => ({ "--i": i }) as CSSProperties;
