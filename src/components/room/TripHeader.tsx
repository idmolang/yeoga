import Icon from "@/components/Icon";
import { formatRange } from "@/lib/date";
import { ddayText, STAGES, type Stage } from "@/lib/stage";
import type { TripRow } from "@/types/db";

export default function TripHeader({ trip, stage, people, budget }: { trip: TripRow; stage: Stage; people: string; budget: string }) {
  const when = trip.start_date && trip.end_date ? formatRange(trip.start_date, trip.end_date) : formatRange(trip.window_start, trip.window_end);
  const index = STAGES.findIndex(s=>s.id===stage);
  return <header className="trip-header"><span className="trip-countdown">{ddayText(trip)}</span><span className="eyebrow"><Icon name="plane" className="size-4" /> OUR TRAVEL JOURNAL</span><h1>{trip.name}</h1><div className="trip-header-meta"><span><Icon name="pin" className="size-3.5" />{trip.destination ?? "여행지 함께 정하는 중"}</span><span><Icon name="calendar" className="size-3.5" />{when}</span><span><Icon name="people" className="size-3.5" />{people}</span><span><Icon name="wallet" className="size-3.5" />1인 {budget}</span></div><ol className="trip-stages" aria-label="여행 단계">{STAGES.map((s,i)=><li key={s.id} aria-current={stage===s.id?"step":undefined}><span className="stage-index">{i<index?<Icon name="check" className="size-3" />:i+1}</span>{s.label}{i<2&&<span className="ml-auto opacity-40" aria-hidden>→</span>}</li>)}</ol></header>;
}
