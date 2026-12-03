"use client";
import type { KeyboardEvent } from "react";
import Icon, { type IconName } from "@/components/Icon";
export default function Tabs<T extends string>({tabs,current,onChange,label}:{tabs:{id:T;label:string;badge?:string|number;icon?:IconName}[];current:T;onChange:(id:T)=>void;label:string}) {
  const onKey=(e:KeyboardEvent,i:number)=>{if(!["ArrowRight","ArrowLeft","Home","End"].includes(e.key))return;e.preventDefault();const next=tabs[e.key==="Home"?0:e.key==="End"?tabs.length-1:(i+(e.key==="ArrowRight"?1:tabs.length-1))%tabs.length];onChange(next.id);document.getElementById(`tab-${next.id}`)?.focus();};
  return <div role="tablist" aria-label={label} className="app-tabs">{tabs.map((t,i)=><button key={t.id} id={`tab-${t.id}`} type="button" role="tab" aria-selected={current===t.id} aria-controls={`panel-${t.id}`} tabIndex={current===t.id?0:-1} onClick={()=>onChange(t.id)} onKeyDown={e=>onKey(e,i)}>{t.icon&&<Icon name={t.icon} className="size-4" />}{t.label}{t.badge!==undefined&&t.badge!==""&&<span className="rounded-full bg-brand-50 px-1.5 text-[10px] text-brand-text">{t.badge}</span>}</button>)}</div>;
}
export function TabPanel({id,children}:{id:string;children:React.ReactNode}) {return <div role="tabpanel" id={`panel-${id}`} aria-labelledby={`tab-${id}`} className="tab-panel" tabIndex={0}>{children}</div>;}
