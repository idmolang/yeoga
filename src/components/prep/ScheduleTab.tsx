"use client";

// F-11 일정: 날짜·시간순으로 보여주고, 슬롯을 눌러 수정하거나 새 일정을 추가·삭제한다. (v0.1 ScheduleTab을 DB 버전으로)
// 슬롯마다 좋아요와 의견을 남길 수 있다.
// "예약 필요"를 체크해 저장하면 할 일 목록에 "{장소} 예약하기"를 추가한다 (같은 제목이 있으면 건너뜀).

import { useState, type FormEvent } from "react";
import FieldError from "@/components/FieldError";
import AddPanel from "@/components/AddPanel";
import ScheduleTimeEditor from "@/components/prep/ScheduleTimeEditor";
import { AddButton, PageTitle, tableCard, tableHead, tableRow, tight } from "@/components/room/desk/ui";
import { useRoomContext } from "@/components/room/RoomContext";
import { badge, badgeTone, card, deleteButton, fieldLabel, input, muted, primaryButton, secondaryButton, dangerButton } from "@/components/styles";
import { dateRange, formatKDate, weekdayLabel } from "@/lib/date";
import { deleteRow, deleteWhere, insertRow, updateRow } from "@/lib/db";
import { BOOKING_DAYS_BEFORE, bookingTodoTitle, deadline } from "@/lib/generate";
import { slotFromTime, slotHasContent } from "@/lib/schedule";
import { sortSlots } from "@/lib/sort";
import { useValidation } from "@/lib/validation";
import type { SlotRow } from "@/types/db";
import { LABELS } from "@/types/trip";

/** 수정 중인 슬롯 id, 또는 새 일정을 추가할 날짜 */
type Editing = { kind: "edit"; id: string } | { kind: "new"; date: string } | null;

const won = (n: number) => `${n.toLocaleString("ko-KR")}원`;

export default function ScheduleTab({ desk }: { desk?: boolean }) {
  const { data, supabase, run, me } = useRoomContext();
  const { trip, slots, likes, comments, todos } = data;
  const [editing, setEditing] = useState<Editing>(null);
  const [notice, setNotice] = useState("");

  const items = sortSlots(slots);
  // 기간 안의 모든 날짜를 보여준다 (슬롯을 다 지운 날에도 추가할 수 있게)
  const days = [...new Set([...dateRange(trip.start_date!, trip.end_date!), ...items.map((s) => s.date)])].sort();
  const totalCost = items.reduce((sum, s) => sum + s.cost, 0);

  const save = async (values: SlotValues, original: SlotRow | null) => {
    const row = {
      date: values.date,
      // 시간을 넣으면 시간대(오전/오후/저녁)를 시간에 맞춘다
      slot: values.time ? slotFromTime(values.time) : (original?.slot ?? "evening"),
      time: values.time,
      place: values.place.trim(),
      activity: values.activity.trim(),
      cost: Number(values.cost) || 0,
      needs_booking: values.needsBooking,
      memo: values.memo.trim(),
    };
    const title = bookingTodoTitle(row.place);
    const addBooking = row.needs_booking && !todos.some((t) => t.title === title);
    const ok = await run(async () => {
      if (original) await updateRow(supabase, "schedule_slots", original.id, row);
      else await insertRow(supabase, "schedule_slots", { ...row, trip_id: trip.id });
      if (addBooking) {
        await insertRow(supabase, "todos", { trip_id: trip.id, title, ...deadline(trip.start_date!, BOOKING_DAYS_BEFORE) });
      }
    });
    if (ok) {
      setNotice(addBooking ? `할 일 목록에 "${title}"을(를) 추가했어요.` : "");
      setEditing(null);
    }
  };

  const remove = async (s: SlotRow) => {
    if (slotHasContent(s) && !confirm("이 일정을 삭제할까요? 의견과 좋아요도 함께 지워져요.")) return;
    if (await run(() => deleteRow(supabase, "schedule_slots", s.id))) setEditing(null);
  };

  const toggleLike = (s: SlotRow, liked: boolean) =>
    run(() =>
      liked
        ? deleteWhere(supabase, "slot_likes", { slot_id: s.id, user_id: me })
        : insertRow(supabase, "slot_likes", { slot_id: s.id, trip_id: trip.id, user_id: me }),
    );

  if (desk) {
    const start = trip.start_date!;
    const end = trip.end_date!;
    const endText = start.slice(0, 7) === end.slice(0, 7) ? `${Number(end.slice(8))}일(${weekdayLabel(end)})` : tight(formatKDate(end));
    const sub = `${tight(formatKDate(start))}${start === end ? "" : ` ~ ${endText}`}${trip.destination ? ` · ${trip.destination}` : ""}`;
    const addFirst = () => {
      setEditing({ kind: "new", date: days[0] });
      setTimeout(() => {
        const f = document.querySelector<HTMLElement>('form[aria-label="일정 추가"]');
        f?.scrollIntoView({ behavior: "smooth", block: "center" });
        f?.querySelector<HTMLElement>("input:not([type=checkbox])")?.focus({ preventScroll: true });
      }, 80);
    };
    return (
      <section className="space-y-6">
        <PageTitle title="일정" sub={sub} action={<AddButton label="일정 추가" onClick={addFirst} />} />
        {totalCost > 0 && <p className="text-sm text-(--f-sub)">예상 비용 합계 {won(totalCost)}</p>}
        {notice && (
          <p role="status" className="rounded-xl bg-(--f-brand-50) px-4 py-3 text-sm text-(--f-brand)">
            {notice}
          </p>
        )}
        {days.map((date, i) => {
          const dayItems = items.filter((s) => s.date === date);
          return (
            <div key={date} className={`${tableCard} schedule-day`}>
              <h3 className="flex h-11 items-center text-base font-bold">{i + 1}일차 · {tight(formatKDate(date))}</h3>
              <div className={tableHead}>
                <span className="w-24">시간</span>
                <span className="min-w-0 flex-1">일정</span>
              </div>
              {dayItems.length === 0 && <p className="border-t border-(--f-line) py-4 text-sm text-(--f-mute)">아직 일정이 없어요.</p>}
              {dayItems.map((s) => {
                const open = editing?.kind === "edit" && editing.id === s.id;
                const slotLikes = likes.filter((l) => l.slot_id === s.id);
                const liked = slotLikes.some((l) => l.user_id === me);
                const slotComments = comments.filter((c) => c.slot_id === s.id);
                return (
                  <div key={s.id} className="border-t border-(--f-line)">
                    <div className="flex items-center gap-3 py-[13px] text-sm">
                      <span className="w-24 font-medium text-(--f-brand)">{s.time || LABELS.slot[s.slot]}</span>
                      <button type="button" onClick={() => setEditing(open ? null : { kind: "edit", id: s.id })} aria-expanded={open} className="min-w-0 flex-1 text-left">
                        {s.place || s.activity ? (
                          <>
                            {s.place}
                            {s.place && s.activity && " · "}
                            {s.activity}
                          </>
                        ) : (
                          <span className="text-(--f-mute)">비어 있음 (눌러서 채우기)</span>
                        )}
                        {s.memo && <span className="block text-xs text-(--f-mute)">{s.memo}</span>}
                        <span className="mt-0.5 flex flex-wrap gap-1.5 empty:hidden">
                          {s.needs_booking && <span className={`${badge} ${badgeTone.amber}`}>예약</span>}
                          {s.cost > 0 && <span className={`${badge} ${badgeTone.gray}`}>{won(s.cost)}</span>}
                          {slotComments.length > 0 && <span className={`${badge} ${badgeTone.sky}`}>의견 {slotComments.length}</span>}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleLike(s, liked)}
                        aria-pressed={liked}
                        aria-label={`좋아요 ${slotLikes.length}개${liked ? ", 내가 누름" : ""}`}
                        className={`shrink-0 rounded-lg px-2 py-1 text-sm ${liked ? "text-rose-600" : "text-(--f-mute)"} hover:bg-(--f-gray)`}
                      >
                        {liked ? "♥" : "♡"} {slotLikes.length}
                      </button>
                    </div>
                    {open && (
                      <div className="space-y-3 pb-3">
                        <SlotForm key={s.id} trip={trip} initial={s} onSave={(v) => save(v, s)} onCancel={() => setEditing(null)} onDelete={() => remove(s)} />
                        <Comments slotId={s.id} />
                      </div>
                    )}
                  </div>
                );
              })}
              <div className="border-t border-(--f-line) py-3">
                {editing?.kind === "new" && editing.date === date ? (
                  <SlotForm key={`new-${date}`} trip={trip} initial={null} date={date} onSave={(v) => save(v, null)} onCancel={() => setEditing(null)} />
                ) : (
                  <button type="button" onClick={() => setEditing({ kind: "new", date })} className="text-sm font-medium text-(--f-brand) hover:underline">
                    + 일정 추가
                  </button>
                )}
              </div>
            </div>
          );
        })}
        <AddPanel id="add-times" title="출발 · 귀가 시간 확인"><ScheduleTimeEditor /></AddPanel>
      </section>
    );
  }

  return (
    <section className="space-y-6">
      <AddPanel id="add-times" title="출발 · 귀가 시간 확인"><ScheduleTimeEditor /></AddPanel>
      {totalCost > 0 && <p className={muted}>예상 비용 합계 {won(totalCost)}</p>}
      {notice && (
        <p role="status" className="rounded-lg bg-brand-50 px-4 py-3 text-sm text-brand-text">
          {notice}
        </p>
      )}

      {days.map((date, i) => {
        const dayItems = items.filter((s) => s.date === date);
        return (
          <div key={date} className="schedule-day space-y-2">
            <h3 className="font-semibold">
              {i + 1}일차 <span className="text-sm font-normal text-text-tertiary">{formatKDate(date)}</span>
            </h3>

            <ul className="space-y-1">
              {dayItems.map((s) => {
                const open = editing?.kind === "edit" && editing.id === s.id;
                const slotLikes = likes.filter((l) => l.slot_id === s.id);
                const liked = slotLikes.some((l) => l.user_id === me);
                const slotComments = comments.filter((c) => c.slot_id === s.id);
                return (
                  <li key={s.id} className="rounded-lg ring-line has-[form]:ring-1">
                    <div className="flex items-start gap-1">
                      <button
                        type="button"
                        onClick={() => setEditing(open ? null : { kind: "edit", id: s.id })}
                        aria-expanded={open}
                        className="flex min-w-0 flex-1 items-start gap-3 rounded-lg px-2 py-2 text-left text-sm hover:bg-surface-sunken"
                      >
                        <span className="w-11 shrink-0 text-text-tertiary">{s.time || LABELS.slot[s.slot]}</span>
                        <span className="min-w-0 flex-1">
                          {s.place || s.activity ? (
                            <>
                              {s.place && <span className="font-medium">{s.place}</span>}
                              {s.place && s.activity && " · "}
                              {s.activity}
                            </>
                          ) : (
                            <span className="text-text-tertiary">비어 있음 (눌러서 채우기)</span>
                          )}
                          {s.memo && <span className="block text-xs text-text-tertiary">{s.memo}</span>}
                          <span className="mt-0.5 flex flex-wrap gap-1.5">
                            {s.needs_booking && <span className={`${badge} ${badgeTone.amber}`}>예약</span>}
                            {s.cost > 0 && <span className={`${badge} ${badgeTone.gray}`}>{won(s.cost)}</span>}
                            {slotComments.length > 0 && <span className={`${badge} ${badgeTone.sky}`}>의견 {slotComments.length}</span>}
                          </span>
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleLike(s, liked)}
                        aria-pressed={liked}
                        aria-label={`좋아요 ${slotLikes.length}개${liked ? ", 내가 누름" : ""}`}
                        className={`shrink-0 rounded-md px-2 py-2 text-sm ${liked ? "text-rose-600" : "text-text-tertiary"} hover:bg-surface-sunken`}
                      >
                        {liked ? "♥" : "♡"} {slotLikes.length}
                      </button>
                    </div>
                    {open && (
                      <div className="space-y-3 p-2">
                        <SlotForm key={s.id} trip={trip} initial={s} onSave={(v) => save(v, s)} onCancel={() => setEditing(null)} onDelete={() => remove(s)} />
                        <Comments slotId={s.id} />
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>

            {editing?.kind === "new" && editing.date === date ? (
              <SlotForm key={`new-${date}`} trip={trip} initial={null} date={date} onSave={(v) => save(v, null)} onCancel={() => setEditing(null)} />
            ) : (
              <button type="button" onClick={() => setEditing({ kind: "new", date })} className="px-2 text-sm font-medium text-brand-text hover:underline">
                + 일정 추가
              </button>
            )}
          </div>
        );
      })}
    </section>
  );
}

interface SlotValues {
  date: string;
  time: string;
  place: string;
  activity: string;
  cost: string;
  needsBooking: boolean;
  memo: string;
}

function SlotForm({
  trip,
  initial,
  date,
  onSave,
  onCancel,
  onDelete,
}: {
  trip: { start_date: string | null; end_date: string | null };
  initial: SlotRow | null;
  date?: string;
  onSave: (v: SlotValues) => Promise<void>;
  onCancel: () => void;
  onDelete?: () => void;
}) {
  const v = useValidation(`slot-${initial?.id ?? `new-${date}`}`);
  const [form, setForm] = useState<SlotValues>({
    date: initial?.date ?? date ?? trip.start_date!,
    time: initial?.time ?? "",
    place: initial?.place ?? "",
    activity: initial?.activity ?? "",
    cost: initial?.cost ? String(initial.cost) : "",
    needsBooking: initial?.needs_booking ?? false,
    memo: initial?.memo ?? "",
  });
  const [pending, setPending] = useState(false);
  const set = <K extends keyof SlotValues>(key: K, value: SlotValues[K]) => setForm((p) => ({ ...p, [key]: value }));

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!v.validate(e.currentTarget)) return;
    setPending(true);
    await onSave(form);
    setPending(false);
  };

  return (
    <form noValidate onSubmit={handleSubmit} onChangeCapture={v.clearOnChange} className={card} aria-label={initial ? "일정 수정" : "일정 추가"}>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <label className="block space-y-1">
            <span className={fieldLabel}>날짜</span>
            <input {...v.field("date")} type="date" className={input} required min={trip.start_date!} max={trip.end_date!} value={form.date} onChange={(e) => set("date", e.target.value)} />
          </label>
          <FieldError id={v.errorId("date")} message={v.errors.date} />
        </div>
        <label className="block space-y-1">
          <span className={fieldLabel}>시간 (선택)</span>
          <input type="time" name="time" className={input} value={form.time} onChange={(e) => set("time", e.target.value)} />
        </label>
      </div>
      <div className="space-y-1">
        <label className="block space-y-1">
          <span className={fieldLabel}>장소</span>
          <input {...v.field("place")} className={input} required maxLength={50} placeholder="예: 해운대 해수욕장" value={form.place} onChange={(e) => set("place", e.target.value)} />
        </label>
        <FieldError id={v.errorId("place")} message={v.errors.place} />
      </div>
      <label className="block space-y-1">
        <span className={fieldLabel}>할 일 (선택)</span>
        <input name="activity" className={input} maxLength={100} placeholder="예: 바다 산책, 점심" value={form.activity} onChange={(e) => set("activity", e.target.value)} />
      </label>
      <div className="space-y-1">
        <label className="block space-y-1">
          <span className={fieldLabel}>예상 비용 (원, 선택)</span>
          <input {...v.field("cost")} type="number" inputMode="numeric" className={input} min={0} step={1} placeholder="0" value={form.cost} onChange={(e) => set("cost", e.target.value)} />
        </label>
        <FieldError id={v.errorId("cost")} message={v.errors.cost} />
      </div>
      <label className="flex items-center gap-2">
        <input type="checkbox" name="needsBooking" checked={form.needsBooking} onChange={(e) => set("needsBooking", e.target.checked)} />
        예약 필요 <span className="text-xs text-text-tertiary">(할 일에 &quot;예약하기&quot; 자동 추가)</span>
      </label>
      <label className="block space-y-1">
        <span className={fieldLabel}>메모 (선택)</span>
        <textarea name="memo" className={input} rows={2} maxLength={300} value={form.memo} onChange={(e) => set("memo", e.target.value)} />
      </label>
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={pending} className={`flex-1 ${primaryButton}`}>저장</button>
        <button type="button" onClick={onCancel} className={secondaryButton}>취소</button>
        {onDelete && <button type="button" onClick={onDelete} className={dangerButton}>삭제</button>}
      </div>
    </form>
  );
}

/** 슬롯별 의견 */
function Comments({ slotId }: { slotId: string }) {
  const { data, supabase, run, me, nameOf } = useRoomContext();
  const v = useValidation(`comment-${slotId}`);
  const [body, setBody] = useState("");
  const list = data.comments.filter((c) => c.slot_id === slotId);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!v.validate(e.currentTarget)) return;
    if (await run(() => insertRow(supabase, "slot_comments", { slot_id: slotId, trip_id: data.trip.id, user_id: me, body: body.trim() }))) setBody("");
  };

  return (
    <div className="space-y-2 px-1">
      <p className="text-sm font-semibold">의견 {list.length > 0 && list.length}</p>
      <ul className="space-y-1.5">
        {list.map((c) => (
          <li key={c.id} className="flex items-start gap-2 text-sm">
            <span className="min-w-0 flex-1">
              <strong className="mr-1.5">{nameOf(c.user_id)}</strong>
              {c.body}
            </span>
            {c.user_id === me && (
              <button type="button" className={deleteButton} aria-label="내 의견 삭제" onClick={() => run(() => deleteRow(supabase, "slot_comments", c.id))}>
                삭제
              </button>
            )}
          </li>
        ))}
      </ul>
      <form noValidate onSubmit={handleSubmit} onChangeCapture={v.clearOnChange} className="space-y-1">
        <div className="flex items-end gap-2">
          <label className="block min-w-0 flex-1 space-y-1">
            <span className="sr-only">의견 내용</span>
            <textarea {...v.field("body")} className={`${input} text-sm`} rows={1} required maxLength={200} placeholder="의견 남기기 (200자)" value={body} onChange={(e) => setBody(e.target.value)} />
          </label>
          <button type="submit" className={secondaryButton}>등록</button>
        </div>
        <FieldError id={v.errorId("body")} message={v.errors.body} />
      </form>
    </div>
  );
}
