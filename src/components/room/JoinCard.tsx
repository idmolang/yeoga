"use client";

// F-03 참여하기: 초대 링크로 들어온 사람이 표시 이름을 정하고 참여한다 (기본값은 소셜 닉네임)
// Figma 남은 화면 v2 / 초대 링크로 참여하기 (PC) · 390 (모바일은 안내가 본문 아래로)

import { useRouter } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";
import FieldError from "@/components/FieldError";
import FigmaIcon, { type FigmaIconName } from "@/components/room/desk/FigmaIcon";
import ShellPanel, { PanelFrame, PanelStep } from "@/components/shell/Panel";
import SetHeader from "@/components/shell/SetHeader";
import { btnPrimaryL, fieldHint, fieldInput, fieldLabel, ScreenTitle } from "@/components/shell/ui";
import { formatKRangeTight } from "@/lib/date";
import { errorMessage, joinTrip } from "@/lib/db";
import { createClient } from "@/lib/supabase/client";
import { useValidation } from "@/lib/validation";
import type { TripPreview } from "@/types/db";

function Row({ icon, label, value }: { icon: FigmaIconName; label: string; value: string }) {
  return (
    <div className="flex items-center gap-2.5 text-sm leading-[1.6]">
      <FigmaIcon name={icon} size={18} className="text-(--f-mute)" />
      <span className="w-20 shrink-0 text-xs text-(--f-sub)">{label}</span>
      <span className="min-w-0 flex-1 font-medium">{value}</span>
    </div>
  );
}

export default function JoinCard({ code, preview, defaultName }: { code: string; preview: TripPreview; defaultName: string }) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const v = useValidation("join");
  const [name, setName] = useState(defaultName);
  const [pending, setPending] = useState(false);
  const host = preview.host_name ?? "친구";

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!v.validate(e.currentTarget)) return;
    setPending(true);
    try {
      await joinTrip(supabase, code, name.trim());
      router.refresh(); // 서버 컴포넌트가 다시 그려지며 여행방이 보인다
    } catch (err) {
      const msg = errorMessage(err);
      v.setError("displayName", msg.includes("같은 이름") ? "이미 같은 이름의 참여자가 있어요. 다른 이름을 써 주세요." : msg);
      setPending(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-[640px] flex-col gap-6 lg:mx-0">
      <SetHeader crumbs={["초대받은 여행"]} />
      <ScreenTitle title="여행에 초대받았어요" sub={`${host}님이 이 여행방에 초대했어요. 참여하면 왼쪽 목록에 이 여행이 생겨요.`} />

      <section className="flex flex-col gap-3 rounded-2xl border border-(--f-line) bg-(--f-card) p-[21px] lg:p-6" aria-label="여행 미리보기">
        <h2 className="text-lg font-bold leading-[1.45] tracking-[-0.005em]">{preview.name}</h2>
        <Row icon="me" label="방장" value={host} />
        <Row icon="schedule" label="후보 시기" value={formatKRangeTight(preview.window_start, preview.window_end)} />
        <Row icon="eungdap" label="참여 인원" value={`${preview.member_count}명 참여 중`} />
      </section>

      <form noValidate onSubmit={handleSubmit} onChangeCapture={v.clearOnChange} className="flex flex-col gap-4 rounded-2xl border border-(--f-line) bg-(--f-card) p-[21px] lg:p-6">
        <div className="flex flex-col gap-2">
          <label htmlFor="join-name" className={fieldLabel}>표시 이름</label>
          <input id="join-name" {...v.field("displayName")} type="text" className={fieldInput} required maxLength={10} value={name} onChange={(e) => setName(e.target.value)} />
          <FieldError id={v.errorId("displayName")} message={v.errors.displayName} />
          <p className={fieldHint}>친구들에게 이 이름으로 보여요. 1~10자, 나중에 바꿀 수 있어요.</p>
        </div>
        <button type="submit" disabled={pending} className={`${btnPrimaryL} w-full`}>
          {pending ? "참여하는 중…" : "참여하기"}
        </button>
      </form>

      <ShellPanel inline>
        <PanelFrame title="참여하면 이렇게 이어져요">
          <PanelStep n={1} title="날짜·예산을 묻는 설문" sub="버튼만 누르면 돼요" />
          <PanelStep n={2} title="방장이 확정하면" sub="준비를 같이 챙겨요" />
        </PanelFrame>
      </ShellPanel>
    </div>
  );
}
