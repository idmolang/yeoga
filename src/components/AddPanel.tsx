import type { ReactNode } from "react";
import Icon from "@/components/Icon";
/** Native disclosure keeps keyboard interaction and fields intact without a second fixed CTA. */
export default function AddPanel({ title, children, id }: { title: string; children: ReactNode; id?: string }) {
  return <details id={id} className="add-panel"><summary><span className="add-panel-icon"><Icon name="plus" /></span>{title}<Icon name="chevron" className="ml-auto size-4" /></summary><div className="add-panel-body">{children}</div></details>;
}
