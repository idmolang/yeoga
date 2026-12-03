"use client";
import { useState } from "react";
import Icon, { type IconName } from "@/components/Icon";
import BudgetTab from "@/components/prep/BudgetTab";
import PackingTab from "@/components/prep/PackingTab";
import ScheduleTab from "@/components/prep/ScheduleTab";
import SettleTab from "@/components/prep/SettleTab";
import TodoTab from "@/components/prep/TodoTab";
import BookingLinks from "@/components/prep/BookingLinks";
import { useRoomContext } from "@/components/room/RoomContext";
import Tabs, { TabPanel } from "@/components/Tabs";
type Tab = "todo" | "schedule" | "budget" | "packing" | "settle" | "booking";
const sections: {id:Tab;label:string;icon:IconName;title:string;desc:string}[] = [
  {id:"todo",label:"할 일",icon:"list",title:"조금씩, 같이 준비해요",desc:"할 일을 나눠 맡으면 여행 준비도 가벼워져요."},
  {id:"schedule",label:"일정",icon:"calendar",title:"우리의 하루를 채워요",desc:"일정을 누르면 시간과 장소, 의견을 함께 고칠 수 있어요."},
  {id:"budget",label:"예산",icon:"wallet",title:"경비도 한눈에",desc:"계획한 예산과 실제로 쓴 돈을 비교해 보세요."},
  {id:"packing",label:"준비물",icon:"bag",title:"설렘까지 챙겼나요?",desc:"같이 쓸 물건과 내가 챙길 물건을 확인해요."},
  {id:"settle",label:"정산",icon:"people",title:"즐거운 여행의 마무리",desc:"실제 지출을 기준으로 서로 주고받을 금액을 정리했어요."},
  {id:"booking",label:"예약",icon:"external",title:"예약하러 떠나볼까요?",desc:"여행에 필요한 예약 사이트를 한곳에 모았어요."},
];
export default function PrepView(){const {data}=useRoomContext();const [tab,setTab]=useState<Tab>("todo");const current=sections.find(s=>s.id===tab)!;return <div className="space-y-6"><Tabs label="여행 준비" tabs={sections.map(s=>({...s,badge:s.id==="todo"?data.todos.filter(t=>!t.done).length||"":""}))} current={tab} onChange={setTab}/><div className="prep-heading"><span><Icon name={current.icon}/></span><div><h2>{current.title}</h2><p>{current.desc}</p></div></div><TabPanel id={tab}>{tab==="todo"&&<TodoTab/>}{tab==="schedule"&&<ScheduleTab/>}{tab==="budget"&&<BudgetTab/>}{tab==="packing"&&<PackingTab/>}{tab==="settle"&&<SettleTab/>}{tab==="booking"&&<BookingLinks/>}</TabPanel></div>}
