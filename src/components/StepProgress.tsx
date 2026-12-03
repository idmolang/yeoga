export default function StepProgress({ step, total }: { step: number; total: number }) {
  return <div className="step-progress"><div className="step-progress-track" aria-hidden>{Array.from({length:total},(_,i)=><span key={i} className={i<=step?"active":""} />)}</div><p className="step-progress-label" aria-live="polite"><b>{step+1}</b> / {total}</p></div>;
}
