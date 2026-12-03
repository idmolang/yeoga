"use client";

// F-10 할 일: 마감일 순으로 보여주고 완료 체크·추가·삭제, 참여자 중 담당자 배정 (v0.1 TodoTab을 DB 버전으로)

import { useState, type FormEvent } from "react";
import EmptyState from "@/components/EmptyState";
import AddPanel from "@/components/AddPanel";
import FieldError from "@/components/FieldError";
import BookingLinks from "@/components/prep/BookingLinks";
import { AddButton, CheckBox, openAdd, PageTitle, TrashButton, tableCard, tableHead, tableRow } from "@/components/room/desk/ui";
import { useRoomContext } from "@/components/room/RoomContext";
import { badge, badgeTone, card, deleteButton, fieldLabel, input, primaryButton } from "@/components/styles";
import { kindOfTodo } from "@/lib/booking";
import { addDays, ddayLabel } from "@/lib/date";
import { deleteRow, insertRow, updateRow } from "@/lib/db";
import { sortTodos } from "@/lib/sort";
import { useValidation } from "@/lib/validation";

const EMPTY_FORM = { title: "", dueDate: "", assignee: "" };

export default function TodoTab({ desk }: { desk?: boolean }) {
  const { data, supabase, run, going, nameOf } = useRoomContext();
  const { trip, todos } = data;
  const v = useValidation("todo");
  const [form, setForm] = useState(EMPTY_FORM);
  const maxDue = addDays(trip.start_date!, -1); // 마감일은 출발 전날까지
  const set = (key: keyof typeof EMPTY_FORM, value: string) => setForm((p) => ({ ...p, [key]: value }));

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!v.validate(e.currentTarget)) return;
    const ok = await run(() =>
      insertRow(supabase, "todos", {
        trip_id: trip.id,
        title: form.title.trim(),
        due_date: form.dueDate || null,
        assignee_id: form.assignee || null,
      }),
    );
    if (ok) setForm(EMPTY_FORM);
  };

  const doneCount = todos.filter((t) => t.done).length;

  const addPanel = (
      <AddPanel id="add-todo" title="할 일 추가하기">
      <form noValidate onSubmit={handleSubmit} onChangeCapture={v.clearOnChange} className={card} aria-label="할 일 추가">
        <div className="space-y-1">
          <label className="block space-y-1">
            <span className={fieldLabel}>할 일</span>
            <input {...v.field("title")} className={input} required maxLength={50} placeholder="예: 렌터카 보험 확인" value={form.title} onChange={(e) => set("title", e.target.value)} />
          </label>
          <FieldError id={v.errorId("title")} message={v.errors.title} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="block space-y-1">
              <span className={fieldLabel}>마감일 (선택)</span>
              <input {...v.field("dueDate")} type="date" className={input} max={maxDue} value={form.dueDate} onChange={(e) => set("dueDate", e.target.value)} />
            </label>
            <FieldError id={v.errorId("dueDate")} message={v.errors.dueDate} />
          </div>
          <label className="block space-y-1">
            <span className={fieldLabel}>담당자 (선택)</span>
            <select className={input} name="assignee" value={form.assignee} onChange={(e) => set("assignee", e.target.value)}>
              <option value="">정하지 않음</option>
              {going.map((m) => (
                <option key={m.user_id} value={m.user_id}>{m.display_name}</option>
              ))}
            </select>
          </label>
        </div>
        <button type="submit" className={`w-full ${primaryButton}`}>할 일 추가</button>
      </form>
      </AddPanel>
  );

  if (desk) {
    return (
      <section className="space-y-6">
        <PageTitle title="할 일" sub={`${todos.length}개 중 ${doneCount}개 끝냈어요`} action={<AddButton label="할 일 추가" onClick={() => openAdd("add-todo")} />} />
        {todos.length === 0 ? (
          <EmptyState icon="calendar" title="할 일이 아직 없어요">숙소 예약, 렌터카처럼 누군가 해야 할 일을 적고 담당자를 정해 보세요.</EmptyState>
        ) : (
          <div className={tableCard}>
            <div className={tableHead}>
              <span className="w-12">완료</span>
              <span className="min-w-0 flex-1">할 일</span>
              <span className="w-[140px]">담당</span>
              <span className="w-8" />
            </div>
            {sortTodos(todos).map((todo) => (
              <div key={todo.id} className={tableRow}>
                <span className="w-12">
                  <CheckBox checked={todo.done} label={`${todo.title} 완료`} onChange={() => run(() => updateRow(supabase, "todos", todo.id, { done: !todo.done }))} />
                </span>
                <div className="min-w-0 flex-1 space-y-1">
                  <p className={todo.done ? "text-(--f-mute)" : "text-(--f-text)"}>
                    {todo.title}
                    {todo.urgent && !todo.done && <span className="ml-2 rounded-md bg-red-50 px-1.5 py-0.5 text-xs font-medium text-(--f-err)">급함</span>}
                    {todo.due_date && <span className="ml-2 text-xs text-(--f-mute)">{ddayLabel(todo.due_date)}</span>}
                  </p>
                  {kindOfTodo(todo.title) && <BookingLinks kinds={[kindOfTodo(todo.title)!]} compact />}
                </div>
                <select
                  className={`h-[22px] w-[140px] cursor-pointer appearance-none bg-transparent !text-sm ${todo.assignee_id ? "text-(--f-sub)" : "text-(--f-mute)"}`}
                  value={todo.assignee_id ?? ""}
                  onChange={(e) => run(() => updateRow(supabase, "todos", todo.id, { assignee_id: e.target.value || null }))}
                  aria-label={`${todo.title} 담당자`}
                >
                  <option value="">담당 없음</option>
                  {going.map((m) => (
                    <option key={m.user_id} value={m.user_id}>{m.display_name}</option>
                  ))}
                  {todo.assignee_id && !going.some((m) => m.user_id === todo.assignee_id) && <option value={todo.assignee_id}>{nameOf(todo.assignee_id)}</option>}
                </select>
                <TrashButton label={`${todo.title} 삭제`} onClick={() => run(() => deleteRow(supabase, "todos", todo.id))} />
              </div>
            ))}
          </div>
        )}
        {addPanel}
      </section>
    );
  }

  return (
    <section className="space-y-4">
      {addPanel}

      <div className="space-y-2">
        {todos.length === 0 ? (
          <EmptyState icon="calendar" title="할 일이 아직 없어요">숙소 예약, 렌터카처럼 누군가 해야 할 일을 적고 담당자를 정해 보세요.</EmptyState>
        ) : (
          <p className="text-xl font-bold">{`할 일 ${todos.length}개 중 ${doneCount}개 끝`}</p>
        )}
        <div className="h-1 overflow-hidden rounded-sm bg-surface-sunken" aria-hidden>
          <div className="h-full rounded-sm bg-brand-500" style={{ width: `${todos.length ? (doneCount / todos.length) * 100 : 0}%` }} />
        </div>
      </div>

      <ul className="divide-y divide-line rounded-2xl border border-line bg-surface px-5">
        {sortTodos(todos).map((todo) => (
          <li key={todo.id} className="space-y-1.5 py-3.5">
            <div className="todo-item-main flex flex-wrap items-center gap-3">
              <label className="flex w-full min-w-0 items-center gap-3">
                <input type="checkbox" className="shrink-0" checked={todo.done} onChange={() => run(() => updateRow(supabase, "todos", todo.id, { done: !todo.done }))} />
                <span className={`min-w-0 ${todo.done ? "text-text-tertiary line-through" : ""}`}>{todo.title}</span>
              </label>
              {todo.urgent && !todo.done && <span className={`${badge} ${badgeTone.red}`}>급함</span>}
              <span className="w-12 shrink-0 text-right text-sm text-text-tertiary">{todo.due_date ? ddayLabel(todo.due_date) : "-"}</span>
              <button type="button" onClick={() => run(() => deleteRow(supabase, "todos", todo.id))} className={deleteButton} aria-label={`${todo.title} 삭제`}>
                삭제
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2 pl-7">
              <label className="flex items-center gap-1.5 text-sm text-text-tertiary">
                <span>담당</span>
                <select
                  className="rounded-md border border-line bg-surface px-2 py-1"
                  value={todo.assignee_id ?? ""}
                  onChange={(e) => run(() => updateRow(supabase, "todos", todo.id, { assignee_id: e.target.value || null }))}
                  aria-label={`${todo.title} 담당자`}
                >
                  <option value="">없음</option>
                  {going.map((m) => (
                    <option key={m.user_id} value={m.user_id}>{m.display_name}</option>
                  ))}
                  {todo.assignee_id && !going.some((m) => m.user_id === todo.assignee_id) && (
                    <option value={todo.assignee_id}>{nameOf(todo.assignee_id)}</option>
                  )}
                </select>
              </label>
              {kindOfTodo(todo.title) && <BookingLinks kinds={[kindOfTodo(todo.title)!]} compact />}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
