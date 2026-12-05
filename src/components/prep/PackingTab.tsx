"use client";

// F-14 준비물: 공용(하나만 있으면 되는 것)과 개인(각자 챙길 것)을 나눠 추가·체크·삭제 (v0.1 PackingTab을 DB 버전으로)
// 이름 중복은 같은 목록 안에서만 막는다 (공용 목록 / 내 개인 목록)

import { useState, type FormEvent } from "react";
import AddPanel from "@/components/AddPanel";
import FieldError from "@/components/FieldError";
import { AddButton, CheckBox, choiceBox, openAdd, PageTitle, TrashButton, tableHead, tableRow } from "@/components/room/desk/ui";
import { useRoomContext } from "@/components/room/RoomContext";
import { btnPrimary, fieldInput, fieldLabel } from "@/components/shell/ui";
import { deleteRow, insertRow, updateRow } from "@/lib/db";
import { groupPacking } from "@/lib/sort";
import { useValidation } from "@/lib/validation";
import type { PackingRow } from "@/types/db";
import { PACKING_GROUPS } from "@/types/trip";

/** "보조 배터리" 와 "보조배터리" 처럼 공백·대소문자만 다른 이름도 같은 것으로 본다 */
const normalize = (name: string) => name.replace(/\s+/g, "").toLowerCase();

export default function PackingTab() {
  const { data, supabase, run, me, going } = useRoomContext();
  const { trip, packing } = data;
  const v = useValidation("packing");
  const [form, setForm] = useState({ name: "", category: "", shared: false });

  const sharedItems = packing.filter((p) => p.shared);
  const myItems = packing.filter((p) => !p.shared && p.owner_id === me);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const name = form.name.trim();
    const list = form.shared ? sharedItems : myItems;
    const dup = list.find((p) => normalize(p.name) === normalize(name));
    const extra = { name: dup ? `"${dup.name}"은(는) 이미 ${form.shared ? "공용" : "내"} 준비물에 있어요.` : undefined };
    if (!v.validate(e.currentTarget, extra)) return;
    const ok = await run(() =>
      insertRow(supabase, "packing_items", {
        trip_id: trip.id,
        name,
        category: form.category,
        shared: form.shared,
        owner_id: form.shared ? null : me,
      }),
    );
    if (ok) setForm({ ...form, name: "" }); // 같은 분류로 연달아 추가하기 쉽게
  };

  // 다른 사람의 개인 준비물 진행률
  const others = going
    .filter((m) => m.user_id !== me)
    .map((m) => {
      const items = packing.filter((p) => !p.shared && p.owner_id === m.user_id);
      return { name: m.display_name, done: items.filter((p) => p.packed).length, total: items.length };
    });

  const addPanel = (
      <AddPanel id="add-packing" title="준비물 추가하기">
      <form noValidate onSubmit={handleSubmit} onChangeCapture={v.clearOnChange} className="space-y-4" aria-label="준비물 추가">
        <fieldset>
          <legend className={`mb-2 ${fieldLabel}`}>공용/개인</legend>
          <div className="grid grid-cols-2 gap-2">
            {[
              [false, "개인 (내가 챙길 것)"],
              [true, "공용 (하나면 됨)"],
            ].map(([value, label]) => (
              <label key={String(value)} className={choiceBox}>
                <input type="radio" name="shared" required checked={form.shared === value} onChange={() => setForm({ ...form, shared: value as boolean })} />
                <span className="text-sm">{label}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="grid gap-3 sm:grid-cols-[1fr_9rem]">
          <div className="space-y-1">
            <label className="flex flex-col gap-1.5">
              <span className={fieldLabel}>준비물</span>
              <input {...v.field("name")} className={fieldInput} required maxLength={30} placeholder="예: 우산" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </label>
            <FieldError id={v.errorId("name")} message={v.errors.name} />
          </div>
          <div className="space-y-1">
            <label className="flex flex-col gap-1.5">
              <span className={fieldLabel}>분류</span>
              <select {...v.field("category")} className={fieldInput} required value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                <option value="" disabled>선택</option>
                {PACKING_GROUPS.map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            </label>
            <FieldError id={v.errorId("category")} message={v.errors.category} />
          </div>
        </div>
        <button type="submit" className={`w-full ${btnPrimary}`}>준비물 추가</button>
      </form>
      </AddPanel>
  );

  return (
    <section className="space-y-6">
      <PageTitle title="준비물" sub="같이 챙길 것과 각자 챙길 것을 나눠서 적어 두세요" action={<AddButton label="준비물 추가" onClick={() => openAdd("add-packing")} />} />
      <DeskPackingCard title="같이 챙길 것" items={sharedItems} run={run} supabase={supabase} />
      <DeskPackingCard title="각자 챙길 것" items={myItems} run={run} supabase={supabase} />
      {others.length > 0 && (
        <ul className="flex flex-wrap gap-2 text-sm">
          {others.map((o) => (
            <li key={o.name} className="rounded-full bg-(--f-gray) px-3 py-1 text-(--f-sub)">
              {o.name} {o.done}/{o.total}
            </li>
          ))}
        </ul>
      )}
      {addPanel}
    </section>
  );
}

/** PC 화면: 챙김 / 준비물 표 카드 (Figma 준비물) */
function DeskPackingCard({ title, items, run, supabase }: { title: string; items: PackingRow[]; run: ReturnType<typeof useRoomContext>["run"]; supabase: ReturnType<typeof useRoomContext>["supabase"] }) {
  return (
    <div className="rounded-2xl border border-(--f-line) bg-(--f-card) px-4 py-2 lg:px-6">
      <h3 className="flex h-11 items-center text-base font-bold">{title}</h3>
      {items.length === 0 ? (
        <p className="border-t border-(--f-line) py-4 text-sm text-(--f-mute)">아직 없어요.</p>
      ) : (
        <>
          <div className={tableHead}>
            <span className="lg:w-12">챙김</span>
            <span className="min-w-0 flex-1">준비물</span>
            <span className="hidden w-8 lg:block" />
          </div>
          {groupPacking(items).flatMap(([group, list]) =>
            list.map((item) => (
              <div key={item.id} className={tableRow}>
                <span className="lg:w-12">
                  <CheckBox checked={item.packed} label={`${item.name} 챙김`} onChange={() => run(() => updateRow(supabase, "packing_items", item.id, { packed: !item.packed }))} />
                </span>
                <p className={`min-w-0 flex-1 ${item.packed ? "text-(--f-mute)" : "text-(--f-text)"}`}>
                  {item.name} <span className="ml-1 text-xs text-(--f-mute)">{group}</span>
                </p>
                <TrashButton label={`${item.name} 삭제`} onClick={() => run(() => deleteRow(supabase, "packing_items", item.id))} />
              </div>
            )),
          )}
        </>
      )}
    </div>
  );
}
