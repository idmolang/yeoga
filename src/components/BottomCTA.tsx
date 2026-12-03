import type { ReactNode } from "react";
/** Keep outside transformed/animated containers so the CTA stays viewport-fixed. */
export default function BottomCTA({ children, note }: { children: ReactNode; note?: string }) {
  return <><div className="h-36" aria-hidden /><div className="bottom-cta"><div className="bottom-cta-inner">{note && <p className="bottom-cta-note">{note}</p>}{children}</div></div></>;
}
