// F-15 예약 사이트 바로가기 버튼 (새 탭, rel="noopener noreferrer")

import Icon from "@/components/Icon";
import FigmaIcon, { type FigmaIconName } from "@/components/room/desk/FigmaIcon";
import { PageTitle, tableCard } from "@/components/room/desk/ui";
import { useRoomContext } from "@/components/room/RoomContext";
import { formatKDate } from "@/lib/date";
import { KIND_LABEL, type BookingKind } from "@/data/booking-sites";
import { bookingLinks, kindsFor } from "@/lib/booking";

const linkClass =
  "inline-flex items-center gap-1 rounded-full border border-line bg-surface px-3 py-1.5 text-sm font-semibold transition-colors duration-(--dur-fast) hover:border-brand-500 hover:text-brand-text focus-visible:outline-2 focus-visible:outline-brand-500";

/** kinds 를 주면 그 종류만 (할 일 옆), 안 주면 여행에 맞는 전체 (일정 탭) */
export default function BookingLinks({ kinds, compact, desk }: { kinds?: BookingKind[]; compact?: boolean; desk?: boolean }) {
  const { data, going } = useRoomContext();
  // 여행에 맞는 종류만 (예: 해외 여행의 "교통편 예매"에는 국내 교통 사이트를 붙이지 않음)
  const show = (kinds ?? kindsFor(data.trip)).filter((k) => kindsFor(data.trip).includes(k));
  if (show.length === 0) return null;
  const links = bookingLinks(data.trip, going.length, show);

  if (desk) {
    const { trip } = data;
    const icon: Record<BookingKind, FigmaIconName> = { flight: "plane", stay: "trip", transit: "booking" };
    const when =
      trip.start_date && trip.end_date
        ? trip.start_date === trip.end_date
          ? formatKDate(trip.start_date).replace(" (", "(")
          : `${formatKDate(trip.start_date).replace(" (", "(")} ~ ${formatKDate(trip.end_date).replace(" (", "(")}`
        : "";
    const info = [trip.destination, when, `${going.length}명`].filter(Boolean).join(" · ");
    return (
      <section className="space-y-6">
        <PageTitle title="예약 바로가기" sub="외부 사이트로 이동해요. 예약과 결제는 각 사이트에서 해요." />
        <ul className={`${tableCard} divide-y divide-(--f-line)`}>
          {links.map((l) => (
            <li key={l.id}>
              <a href={l.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3.5 py-4 transition-colors hover:opacity-80">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-(--f-brand-50) text-(--f-brand)">
                  <FigmaIcon name={icon[l.kind]} size={20} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">{l.name}{l.prefilled && <span aria-label="검색 조건 채움" className="ml-1 text-(--f-brand)">✓</span>}</span>
                  <span className="block text-xs text-(--f-sub)">{KIND_LABEL[l.kind]}{info ? ` · ${info}` : ""}</span>
                </span>
                <span className="text-xs font-medium text-(--f-brand)">사이트 열기</span>
                <FigmaIcon name="right" size={16} className="text-(--f-brand)" />
                <span className="sr-only">(새 탭)</span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    );
  }

  if (compact) {
    return (
      <span className="flex flex-wrap gap-1.5">
        {links.map((l) => (
          <a key={l.id} href={l.url} target="_blank" rel="noopener noreferrer" className={linkClass}>
            {l.name} <span aria-hidden>↗</span>
            <span className="sr-only">(새 탭)</span>
          </a>
        ))}
      </span>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <p className="font-semibold">예약 사이트 바로가기</p>
        <p className="text-xs text-text-tertiary">예약·결제는 각 사이트에서 직접 해요. ✓ 표시는 여행지·날짜·인원을 채워서 열려요.</p>
      </div>
      {show.map((kind) => (
        <div key={kind} className="booking-group">
          <h3><Icon name="link" className="size-4 text-brand-text" />{KIND_LABEL[kind]}</h3>
            {links
              .filter((l) => l.kind === kind)
              .map((l) => (
                <a key={l.id} href={l.url} target="_blank" rel="noopener noreferrer" >
                  <span>{l.prefilled && <span aria-label="검색 조건 채움" className="text-brand-text">✓</span>}
                  {l.name}</span><Icon name="external" className="size-4 text-text-tertiary" />
                  <span className="sr-only">(새 탭)</span>
                </a>
              ))}
        </div>
      ))}
    </div>
  );
}
