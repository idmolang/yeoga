// 첫 화면(로그인 전): Figma "여가 / 랜딩" 디자인. 상단 메뉴 + 헤드라인/CTA + 여행 대시보드 일러스트.
import Link from "next/link";
import Intro from "@/components/Intro";

const STATS = [["참여 인원", "4명"], ["날짜 후보", "3개"], ["여행지 후보", "2곳"]];
const DAYS = [["금", "4", false], ["토", "5", true], ["일", "6", true], ["월", "7", false]] as const;

export default function Landing() {
  return <div className="landing fl-landing">
    {/* eslint-disable @next/next/no-img-element */}
    <img src="/landing/blob.svg" alt="" aria-hidden className="fl-blob" />
    <img src="/landing/ring.svg" alt="" aria-hidden className="fl-ring" />
    <nav className="fl-nav" aria-label="메인 메뉴">
      <Link href="/" aria-label="여가 홈"><img src="/landing/logo.png" alt="여가" className="fl-logo" /></Link>
      <Link href="/" className="fl-nav-home">홈</Link>
    </nav>
    <section className="fl-hero">
      <Intro className="fl-copy" size="lg">
        <h1>우리, 여행 가자<span className="fl-dot">.</span><br /><em>이제 진짜로<span className="fl-dot">.</span></em></h1>
        <p>링크 하나로 친구들의 날짜, 예산, 여행지를 모아요.<br />의견이 모이면 클릭 한 번으로 여행 계획이 완성됩니다.</p>
        <Link href="/login?next=/new" className="fl-cta">시작하기</Link>
        <small className="fl-note"><span aria-hidden>✓</span>회원가입 없이 바로 참여</small>
      </Intro>
      <Intro className="fl-visual-wrap" size="lg" step={1}>
        <div className="fl-visual" aria-hidden>
          <div className="fl-dash">
            <div className="fl-dash-head">
              <span className="fl-dash-icon">▦</span>
              <div><b>우리의 부산 여행</b><small>친구들과 함께 만드는 주말</small></div>
              <span className="fl-badge">예시</span>
            </div>
            <div className="fl-stats">{STATS.map(([k, v]) => <div key={k}><small>{k}</small><b>{v}</b></div>)}</div>
            <div className="fl-panels">
              <div className="fl-dates"><b>가능한 날짜</b><div>{DAYS.map(([d, n, on]) => <span key={d}><small>{d}</small><i className={on ? "on" : ""}>{n}</i></span>)}</div></div>
              <div className="fl-vote"><b>여행지 투표</b><small>부산</small><span className="track"><i style={{ width: 182 }} className="strong" /></span><small>경주</small><span className="track"><i style={{ width: 74 }} /></span></div>
            </div>
          </div>
          <div className="fl-reco"><span className="fl-reco-icon">✓</span><div><b>최적 일정 추천</b><small>12월 5일 · 부산 · 4명 가능</small></div></div>
          <div className="fl-plane"><img src="/landing/flight.svg" alt="" /></div>
        </div>
      </Intro>
    </section>
  </div>;
}
