/* eslint-disable @next/next/no-img-element */
// 첫 화면(로그인 전): Figma "여가 / 랜딩 v3 · 1280" 디자인. 글꼴은 이 화면에서만 Noto Sans KR(.fl-landing), 앱 나머지는 기존 글꼴.
// 섹션 0 첫 화면 → 1 여가가 하는 일 → 1-1 사실 띠 → 2 어디로 갈까 → 3 단톡방 → 4 PC·휴대폰 → 5 사용자 이야기 → 6 마지막 → 푸터
// 스크롤 등장 애니메이션은 LandingMotion 의 Motion(.m 요소를 --i 순서로 등장)과 Parallax(배경 장식)가 맡는다.
import Link from "next/link";
import type { CSSProperties } from "react";
import { Motion, Parallax, Stories } from "@/components/LandingMotion";
import { mi } from "@/components/motionUtil";

const START = "/login?next=/new";
const A = "/landing/";

const AVATAR: Record<string, string> = { 민: "#ff8a6b", 준: "#3cc48f", 서: "#ffb547", 지: "#8b7cf6" };
function Av({ n, size = 28, className = "" }: { n: string; size?: number; className?: string }) {
  return <i className={`fl-av ${className}`} style={{ "--s": `${size}px`, background: AVATAR[n] } as CSSProperties}>{n}</i>;
}

// 캐릭터(사용자 이야기): Figma 마스크 레이어를 그대로 옮긴 것. 모든 레이어가 같은 원형 마스크(char_hoodie.svg)로 잘린다.
type Layer = { inset: string; pos: string; img: string; wrap?: string };
const CHARACTERS: { bg: string; layers: Layer[] }[] = [
  { bg: "char_background", layers: [
    { inset: "54.17% 18.75% 3.75% 15.83%", pos: "-6.933px -31.466px", img: "char_hoodie1" },
    { inset: "49.58% 44.58% 35.21% 42.08%", pos: "-23.733px -28.533px", img: "char_neck" },
    { inset: "12.95% 30.05% 40.42% 28.75%", pos: "-15.2px -5.087px", img: "char_head" },
    { inset: "68.33% 46.25% 20% 43.75%", pos: "-24.8px -40.533px", img: "char_drawstrings", wrap: "-6.25% -7.29% -5.36% -7.29%" },
    { inset: "51.22% 16.67% 21.58% 65.35%", pos: "-38.627px -29.58px", img: "char_phone" },
    { inset: "61.55% 20% 4.2% 60.88%", pos: "-35.764px -36.19px", img: "char_holdinghand" },
  ] },
  { bg: "char_circlebg", layers: [
    { inset: "14.17% 20.83% 31.58% 30%", pos: "-16px -5.867px", img: "char_tiedbackhair" },
    { inset: "65% 20% 3.75% 20%", pos: "-9.6px -38.4px", img: "char_greenshirt" },
    { inset: "55.42% 39.17% 25% 39.17%", pos: "-21.867px -32.267px", img: "char_neck1" },
    { inset: "16.25% 28.33% 36.25% 28.33%", pos: "-14.933px -7.2px", img: "char_face" },
    { inset: "67.5% 39.17% 7.08% 39.17%", pos: "-21.867px -40px", img: "char_lanyard", wrap: "-4.1% -4.81% 0 -4.81%" },
  ] },
  { bg: "char_background1", layers: [
    { inset: "26.55% 22.97% 31.92% 23.4%", pos: "-11.777px -13.793px", img: "char_curlyhair" },
    { inset: "69.17% 16.67% 2.5% 16.67%", pos: "-7.466px -41.066px", img: "char_sweater" },
    { inset: "60.83% 43.75% 24.17% 43.75%", pos: "-24.8px -35.733px", img: "char_neck2" },
    { inset: "32.6% 28.75% 32.08% 28.75%", pos: "-15.2px -17.667px", img: "char_face1" },
    { inset: "31.67% 31.67% 57.43% 32.08%", pos: "-17.333px -17.066px", img: "char_foreheadcurls" },
    { inset: "12.08% 20% 45.73% 20%", pos: "-9.6px -4.533px", img: "char_gradcap" },
  ] },
];
function Character({ i }: { i: number }) {
  const c = CHARACTERS[i];
  return <span className="fl-char" aria-hidden>
    <img src={`${A}${c.bg}.svg`} alt="" className="fl-char-bg" />
    {c.layers.map((l) => {
      const style = { inset: l.inset, maskImage: `url(${A}char_hoodie.svg)`, maskPosition: l.pos, maskSize: "57.6px 57.6px", maskRepeat: "no-repeat", maskMode: "alpha", maskClip: "no-clip", maskComposite: "intersect" } as CSSProperties;
      return <span key={l.img} className="fl-char-layer" style={style}>
        {l.wrap ? <span style={{ position: "absolute", inset: l.wrap }}><img src={`${A}${l.img}.svg`} alt="" /></span> : <img src={`${A}${l.img}.svg`} alt="" />}
      </span>;
    })}
  </span>;
}

const STORIES = [
  { text: "단톡방에서 날짜 정리하다 지쳤는데, 링크 하나 보내니까 알아서 모였어요", who: "방장 · 대학생", c: 0 },
  { text: "설문 몇 개 누르니까 끝나서 바쁠 때도 부담이 없었어요", who: "참여자 · 사회초년생", c: 1 },
  { text: "예산 얘기를 꺼내기 어려웠는데 구간으로만 보여서 편했어요", who: "방장 · 졸업 여행", c: 2 },
];

const PINS = [
  { name: "강릉", left: 342.4, top: -12.62, photo: "photo_gangneung.png", votes: "1표" },
  { name: "제주", left: 73.84, top: 473.03, photo: "photo_jeju.png", votes: "2표" },
  { name: "여수", left: 177.28, top: 342.39, photo: "photo_yeosu.png", votes: "1표" },
  { name: "부산", left: 341.36, top: 231.3, photo: "photo_busan_lg.png", votes: "3표", big: true },
];

// 조율 현황 히트맵 4줄×7칸. 0 회색 · 1 연함 · 2 중간 · 3 진함
const HEAT_B = [[0, 1, 1, 2, 1, 2, 2], [1, 1, 2, 1, 2, 2, 2], [1, 2, 1, 1, 2, 3, 3], [2, 1, 1, 2, 1, 2, 2]];
const CAL_SEL = new Set([18, 19, 20, 21, 26, 27]);

export default function Landing() {
  return <Parallax className="fl-landing">
    {/* 랜딩 전용 글꼴. 앱 나머지는 카페24 써라운드라 이 화면에서만 불러온다 */}
    {/* eslint-disable-next-line @next/next/no-page-custom-font */}
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700;900&display=swap" precedence="default" />
    <noscript><style>{`[data-m="hide"] .m{opacity:1!important;transform:none!important}`}</style></noscript>

    {/* ───── 섹션 0 · 첫 화면 ───── */}
    <Motion as="section" className="fl-sec fl-hero-sec" threshold={0.05}>
      <div className="fl-canvas fl-hero">
        <img src={`${A}blob.svg`} alt="" aria-hidden className="fl-blob fl-par" />
        <img src={`${A}ring.svg`} alt="" aria-hidden className="fl-ring fl-par" />
        <nav className="fl-nav m" style={mi(0)} aria-label="메인 메뉴">
          <Link href="/" aria-label="여가 홈"><img src={`${A}logo.png`} alt="여가" className="fl-logo" /></Link>
          <Link href="/" className="fl-nav-home">홈</Link>
        </nav>
        <div className="fl-copy">
          <h1 className="m" style={mi(1)}>우리, 여행 가자<span className="fl-dot">.</span><br /><em>이제 진짜로<span className="fl-dot">.</span></em></h1>
          <p className="m" style={mi(2)}>링크 하나로 친구들의 날짜, 예산, 여행지를 모아요.<br />의견이 모이면 클릭 한 번으로 여행 계획이 완성돼요.</p>
          <Link href={START} className="fl-cta m" style={mi(3)}>시작하기</Link>
          <small className="fl-note m" style={mi(4)}><span aria-hidden>✓</span>카카오로 바로 참여</small>
        </div>
        <div className="fl-visual-wrap m m-right" style={mi(2)}>
          <div className="fl-visual" aria-hidden>
            <div className="fl-dash">
              <div className="fl-dash-head">
                <span className="fl-dash-icon">▦</span>
                <div><b>우리의 부산 여행</b><small>친구들과 함께 만드는 주말</small></div>
                <span className="fl-badge">예시</span>
              </div>
              <div className="fl-stats">{[["참여 인원", "4명"], ["날짜 후보", "3개"], ["여행지 후보", "2곳"]].map(([k, v]) => <div key={k}><small>{k}</small><b>{v}</b></div>)}</div>
              <div className="fl-panels">
                <div className="fl-dates"><b>가능한 날짜</b><div>{([["금", "4", false], ["토", "5", true], ["일", "6", true], ["월", "7", false]] as const).map(([d, n, on]) => <span key={d}><small>{d}</small><i className={on ? "on" : ""}>{n}</i></span>)}</div></div>
                <div className="fl-vote"><b>여행지 투표</b><small>부산</small><span className="track"><i style={{ width: 182 }} className="strong bar" /></span><small>경주</small><span className="track"><i style={{ width: 74 }} className="bar" /></span></div>
              </div>
            </div>
            <div className="fl-reco fl-float"><span className="fl-reco-icon">✓</span><div><b>모두 되는 날</b><small>12월 5일 · 부산 · 4명 가능</small></div></div>
            <div className="fl-plane fl-float fl-float-b"><img src={`${A}flight.svg`} alt="" /></div>
          </div>
        </div>
      </div>
    </Motion>

    {/* ───── 섹션 1 · 여가가 하는 일 ───── */}
    <Motion as="section" id="how-it-works" className="fl-sec fl-s1">
      <div className="fl-canvas fl-pad">
        <img src={`${A}s1_blur_a.svg`} alt="" aria-hidden className="fl-abs fl-par" style={{ left: 1040 - 90, top: -120 - 90, width: 380 * 1.4736, height: 380 * 1.4736 }} />
        <img src={`${A}s1_blur_b.svg`} alt="" aria-hidden className="fl-abs fl-par" style={{ left: -160 - 100, top: 420 - 100, width: 420 * 1.4762, height: 420 * 1.4762 }} />
        <img src={`${A}s1_dots.svg`} alt="" aria-hidden className="fl-abs fl-dots" style={{ left: 0, top: 0, width: 1280, height: 760 }} />
        <div className="fl-head">
          <h2 className="m" style={mi(0)}>말만 하던 여행,<br />여가가 끝까지 데려가요</h2>
          <p className="m" style={mi(1)}>단톡방에서 흐지부지되던 여행 얘기를<br />모으고, 정리하고, 준비까지 이어 줘요.</p>
        </div>
        <div className="fl-cards3">
          <article className="fl-fcard m" style={mi(2)}>
            <span className="fl-ficon"><img src={`${A}i_link.svg`} alt="" /></span>
            <h3>링크 하나로 모으기</h3>
            <p>여행방을 만들고 단톡방에 링크만 보내요</p>
            <div className="fl-piece" aria-hidden>
              <div className="fl-copycard"><small>초대 링크</small><div><span>yeoga.vercel.app/t/winter</span><b>복사</b></div></div>
              <div className="fl-pill dark" style={{ left: 150, top: -6 }}><img src={`${A}i_check16.svg`} alt="" />링크를 복사했어요</div>
              <div className="fl-pill white fl-friends" style={{ left: 110, top: 150 }}><span><Av n="준" /><Av n="서" /><Av n="지" /></span>친구들이 들어왔어요</div>
            </div>
          </article>
          <article className="fl-fcard m" style={mi(3)}>
            <span className="fl-ficon"><img src={`${A}i_chart.svg`} alt="" /></span>
            <h3>알아서 정리</h3>
            <p>응답이 모이면 모두 되는 날과 추천 예산이 바로 나와요</p>
            <div className="fl-piece" aria-hidden>
              <div className="fl-heat">
                <small className="t">12월 · 가능한 사람</small>
                <div className="wk">{["일", "월", "화", "수", "목", "금", "토"].map((d) => <span key={d}>{d}</span>)}</div>
                <div className="cells">
                  {(["g", "g", "a", "a", "a", "b", "c"] as const).map((tone, k) => <span key={k} className={`h-${tone}`}>{k >= 2 ? k - 1 : ""}</span>)}
                  {[6, 7, 8, 9, 10, 11, 12].map((d) => <span key={d} className={d === 6 ? "h-c" : d === 7 ? "h-b" : "h-a"}>{d}</span>)}
                </div>
              </div>
              <div className="fl-pill brand" style={{ left: 70, top: 178 }}><img src={`${A}i_calcheck16.svg`} alt="" />모두 되는 날  12월 5~6일</div>
            </div>
          </article>
          <article className="fl-fcard m" style={mi(4)}>
            <span className="fl-ficon"><img src={`${A}i_checksq.svg`} alt="" /></span>
            <h3>확정하면 준비까지</h3>
            <p>할 일, 일정, 정산을 친구들과 같이 챙겨요</p>
            <div className="fl-piece" aria-hidden>
              <div className="fl-todo">
                {([["숙소 예약", "민", "민지", true], ["KTX 예매", "준", "준호", true], ["첫날 저녁 식당 정하기", "서", "서연", false]] as const).map(([t, a, n, done]) => <div key={t}>
                  <span className={`box ${done ? "done" : ""}`}>{done && <img src={`${A}i_check14.svg`} alt="" />}</span>
                  <em className={done ? "" : "now"}>{t}</em>
                  <span className="chip"><Av n={a} size={22} />{n}</span>
                </div>)}
              </div>
              <div className="fl-pill green" style={{ left: 196, top: 4 }}>2/3 끝냈어요</div>
            </div>
          </article>
        </div>
      </div>
    </Motion>

    {/* ───── 섹션 1-1 · 사실 띠 ───── */}
    <Motion as="section" className="fl-band" threshold={0.4}>
      <img src={`${A}band_dots.svg`} alt="" aria-hidden className="fl-abs fl-dots" style={{ left: "50%", marginLeft: -640, top: 0, width: 1280, height: 200 }} />
      <p className="m" style={mi(0)}>설치 없이</p><img src={`${A}band_dot.svg`} alt="" aria-hidden className="m m-pop" style={mi(1)} />
      <p className="m" style={mi(2)}>로그인 한 번</p><img src={`${A}band_dot.svg`} alt="" aria-hidden className="m m-pop" style={mi(3)} />
      <p className="m blue" style={mi(4)}>클릭 몇 번이면 응답 끝</p>
    </Motion>

    {/* ───── 섹션 2 · 어디로 갈까 ───── */}
    <Motion as="section" className="fl-sec fl-s2">
      <div className="fl-canvas fl-pad fl-s2-in">
        <img src={`${A}s2_curve.svg`} alt="" aria-hidden className="fl-abs fl-par" style={{ left: 760, top: -260, width: 720, height: 684 }} />
        <img src={`${A}s2_blur.svg`} alt="" aria-hidden className="fl-abs fl-par" style={{ left: 60 - 110, top: 120 - 110, width: 520 * 1.4231, height: 520 * 1.4231 }} />
        <img src={`${A}dots_760.svg`} alt="" aria-hidden className="fl-abs fl-dots" style={{ left: 0, top: 0, width: 1280, height: 760 }} />
        <div className="fl-map-wrap">
          <div className="fl-map" aria-hidden>
            <img src={`${A}s2_map.svg`} alt="" className="fl-map-img m m-fade" style={{ ...mi(0), left: 132.4, top: 2.02, width: 343, height: 612 }} />
            {PINS.map((p, i) => <div key={p.name} className={`fl-pin m m-pop ${p.big ? "big" : ""}`} style={{ ...mi(i + 1), left: p.left, top: p.top }}>
              <span className="tail"><span><img src={`${A}pin_tail.svg`} alt="" /></span></span>
              <span className="pin-ring"><img src={`${A}${p.big ? "pin_ring_lg" : "pin_ring"}.svg`} alt="" /></span>
              <img src={`${A}${p.photo}`} alt="" className="photo" width={p.big ? 128 : 96} height={p.big ? 128 : 96} />
              <span className="name">{p.name}</span>
              <span className={`vote ${p.big ? "top" : ""}`}>{p.votes}</span>
            </div>)}
          </div>
        </div>
        <div className="fl-s2-text">
          <h2 className="m" style={mi(1)}>바다, 맛집, 야경.<br />이번엔 어디로<br />갈까요?</h2>
          <p className="m" style={mi(2)}>가고 싶은 곳을 올리면 친구들이 투표해요</p>
          <Link href={START} className="fl-search m" style={mi(3)} aria-label="여행방 만들기">
            <span className="f"><img src={`${A}i_pen.svg`} alt="" /><span><b>여행 이름</b><small>무슨 여행이에요?</small></span></span>
            <span className="sep" />
            <span className="f"><img src={`${A}i_calendar.svg`} alt="" /><span><b>언제쯤</b><small>대략 언제 갈까요?</small></span></span>
            <span className="go"><img src={`${A}i_arrow_right22.svg`} alt="" /></span>
          </Link>
        </div>
      </div>
    </Motion>

    {/* ───── 섹션 3 · 단톡방에서 시작해요 ───── */}
    <Motion as="section" className="fl-sec fl-s3">
      <div className="fl-canvas fl-pad">
        <img src={`${A}s3_blur_a.svg`} alt="" aria-hidden className="fl-abs fl-par" style={{ left: -120 - 80, top: -100 - 80, width: 320 * 1.5, height: 320 * 1.5 }} />
        <img src={`${A}s3_blur_b.svg`} alt="" aria-hidden className="fl-abs fl-par" style={{ left: 860 - 90, top: 300 - 90, width: 460 * 1.3914, height: 460 * 1.3914 }} />
        <img src={`${A}s3_dots.svg`} alt="" aria-hidden className="fl-abs fl-dots" style={{ left: 0, top: 0, width: 1280, height: 760 }} />
        <div className="fl-head">
          <h2 className="m" style={mi(0)}>단톡방에서 나온 그 말,<br />그대로 여행이 돼요</h2>
          <div className="fl-head-right m" style={mi(1)}>
            <p>링크를 단톡방에 붙여 넣으면<br />친구들이 눌러서 바로 응답해요.</p>
            <Link href={START} className="fl-cta">여행방 만들기</Link>
          </div>
        </div>
        <div className="fl-scene">
          <div className="fl-chat m m-left" style={mi(2)} aria-hidden>
            <div className="top"><b>졸업 여행 모임</b><span>5명</span></div>
            <div className="body">
              {([["준", "준호", "여행 가자!"], ["서", "서연", "언제?"], ["지", "지우", "나 이날 돼"]] as const).map(([a, n, t], i) => <div key={n} className="row m m-pop" style={mi(3 + i)}>
                <Av n={a} size={34} /><div><small>{n}</small><span className="bub">{t}</span></div>
              </div>)}
              <div className="row me m m-pop" style={mi(6)}><span className="bub me">부산 어때?</span></div>
              <div className="row me m m-pop" style={mi(7)}>
                <div className="linkcard"><span className="ic"><img src={`${A}i_plane20.svg`} alt="" /></span><div><b>여가 · 겨울 졸업 여행</b><small>날짜·예산·여행지 응답하기</small><em>yeoga.vercel.app</em></div></div>
              </div>
            </div>
          </div>
          <span className="fl-turn m m-pop" style={mi(8)} aria-hidden><img src={`${A}i_arrow26.svg`} alt="" /></span>
          <div className="fl-pack m m-right" style={mi(9)} aria-hidden>
            <div className="sum">
              <div className="sum-head"><b>여가가 정리했어요</b><span>예시</span></div>
              <div className="sum-row"><span className="ic"><img src={`${A}i_people22.svg`} alt="" /></span><div><small>참여</small><b>4명</b></div></div>
              <div className="sum-row"><span className="ic"><img src={`${A}i_calendar.svg`} alt="" /></span><div><small>모두 되는 날</small><b>12월 5~6일</b></div></div>
              <div className="sum-row"><img src={`${A}photo_busan_sm.png`} alt="" className="ph" width={44} height={44} /><div><small>여행지 1위</small><b>부산</b></div></div>
            </div>
            <div className="fl-pill white fl-friends fl-float" style={{ left: 200, top: 0 }}><span><Av n="민" /><Av n="준" /><Av n="서" /><Av n="지" /></span>4명 응답</div>
          </div>
        </div>
      </div>
    </Motion>

    {/* ───── 섹션 4 · 방장은 PC로, 친구들은 휴대폰으로 ───── */}
    <Motion as="section" className="fl-sec fl-s4">
      <div className="fl-canvas fl-pad fl-s4-in">
        <img src={`${A}s4_curve.svg`} alt="" aria-hidden className="fl-abs fl-par" style={{ left: -260, top: 300, width: 720, height: 684 }} />
        <img src={`${A}s4_dots.svg`} alt="" aria-hidden className="fl-abs fl-dots" style={{ left: 0, top: 0, width: 1280, height: 760 }} />
        <div className="fl-mock-wrap">
          <div className="fl-mock m m-left" style={mi(0)} aria-hidden>
            <img src={`${A}s4_glow.svg`} alt="" className="glow" />
            <div className="pc">
              <img src={`${A}s4_window_top.svg`} alt="" className="wtop" />
              <div className="side"><i className="logo" /><i className="l" style={{ top: 52, width: 70 }} /><i className="l" style={{ top: 82, width: 60 }} /><i className="sel" /><i className="selbar" />{[142, 172, 202, 232].map((t, k) => <i key={t} className="l" style={{ top: t, width: [70, 60, 50, 70][k] }} />)}</div>
              <div className="mid">
                <b>조율 현황</b>
                <div className="heat">{HEAT_B.flat().map((v, k) => <i key={k} className={`t${v}`} />)}</div>
                {[16, 167].map((l) => <div key={l} className="mini" style={{ left: l }}><i className="a" /><i className="p1" /><i className="p1 b" style={{ top: 60 }} /><i className="p1 c" style={{ top: 84 }} /></div>)}
              </div>
              <div className="panel">
                {([["응답", "4/5명", 10], ["모두 되는 날", "12.19", 80], ["추천 예산", "20~30만", 150]] as const).map(([l, v, t]) => <div key={l} style={{ top: t }}><small>{l}</small><b>{v}</b></div>)}
                <span className="ok">확정하기</span>
              </div>
            </div>
            <div className="phone">
              <div className="scr">
                {[0, 1, 2, 3, 4].map((k) => <i key={k} className={`step ${k === 0 ? "on" : ""}`} style={{ left: 14 + 31 * k }} />)}
                <h4>언제 갈 수<br />있어요?</h4>
                <div className="cal">{Array.from({ length: 2 }).map((_, k) => <span key={`e${k}`} />)}{Array.from({ length: 31 }).map((_, k) => <span key={k} className={CAL_SEL.has(k + 1) ? "sel" : ""}>{k + 1}</span>)}</div>
                <span className="next">다음</span>
              </div>
            </div>
            <div className="fl-pill brand fl-float" style={{ left: 320, top: 4 }}><img src={`${A}i_people16.svg`} alt="" />응답 4/5명</div>
            <div className="fl-pill white fl-float fl-float-b" style={{ left: 300, top: 430 }}><img src={`${A}i_check16_blue.svg`} alt="" />클릭만으로 응답</div>
          </div>
        </div>
        <div className="fl-s4-text">
          <span className="eyebrow m" style={mi(1)}>쉬운 참여</span>
          <h2 className="m" style={mi(2)}>방장은 PC로,<br />친구들은<br />휴대폰으로</h2>
          <p className="m" style={mi(3)}>방장은 넓은 화면에서 응답 현황과 모두 되는 날을 한눈에 보고 확정해요. 친구들은 휴대폰으로 링크를 눌러 몇 번만 고르면 응답이 끝나요.</p>
          <Link href={START} className="fl-cta m" style={mi(4)}>시작하기</Link>
        </div>
      </div>
    </Motion>

    {/* ───── 섹션 5 · 사용자 이야기 ───── */}
    <Motion as="section" className="fl-sec fl-s5">
      <div className="fl-canvas fl-pad">
        <img src={`${A}s5_blur.svg`} alt="" aria-hidden className="fl-abs fl-par" style={{ left: -140 - 100, top: 460 - 100, width: 420 * 1.4762, height: 420 * 1.4762 }} />
        <img src={`${A}s5_curve.svg`} alt="" aria-hidden className="fl-abs fl-par" style={{ left: 700, top: -300, width: 760, height: 722 }} />
        <img src={`${A}dots_760.svg`} alt="" aria-hidden className="fl-abs fl-dots" style={{ left: 0, top: 0, width: 1280, height: 760 }} />
        <Stories
          head={<div className="fl-s5-title"><div className="row"><h2>이런 친구들을<br />위해 만들었어요</h2><span className="tag">예시 사용자</span></div><p>예시로 구성한 내용이에요</p></div>}
          items={STORIES.map((s, i) => <figure key={s.who} className="fl-story m" style={mi(i + 1)}>
            <span className="q" aria-hidden>“</span>
            <blockquote>{s.text}</blockquote>
            <figcaption><Character i={s.c} /><b>{s.who}</b></figcaption>
          </figure>)}
        />
      </div>
    </Motion>

    {/* ───── 섹션 6 · 마지막 행동 유도 ───── */}
    <Motion as="section" className="fl-sec fl-s6">
      <div className="fl-canvas fl-s6-in">
        <img src={`${A}s6_blur_a.svg`} alt="" aria-hidden className="fl-abs fl-par" style={{ left: 980 - 90, top: 380 - 90, width: 420 * 1.4286, height: 420 * 1.4286 }} />
        <img src={`${A}s6_blur_b.svg`} alt="" aria-hidden className="fl-abs fl-par" style={{ left: -120 - 90, top: -160 - 90, width: 460 * 1.3914, height: 460 * 1.3914 }} />
        <img src={`${A}s6_dots.svg`} alt="" aria-hidden className="fl-abs fl-dots" style={{ left: 0, top: 0, width: 1280, height: 640 }} />
        <h2 className="m" style={mi(0)}>이번 여행은<br />진짜로 가 봐요</h2>
        <Link href={START} className="fl-cta white m" style={mi(1)}>시작하기</Link>
        <div className="fl-fc a m m-pop" style={mi(2)} aria-hidden><div className="in fl-float"><span className="avs"><Av n="민" size={30} /><Av n="준" size={30} /><Av n="서" size={30} /><Av n="지" size={30} /></span><div><small>참여</small><b>4명</b></div></div></div>
        <div className="fl-fc b m m-pop" style={mi(3)} aria-hidden><div className="in fl-float fl-float-b"><img src={`${A}photo_busan_sm.png`} alt="" width={44} height={44} className="ph" /><div><small>여행지 1위</small><b>부산</b></div></div></div>
        <div className="fl-fc c m m-pop" style={mi(4)} aria-hidden><div className="in fl-float"><span className="ic"><img src={`${A}i_calendar.svg`} alt="" /></span><div><small>모두 되는 날</small><b>12월 5일</b></div></div></div>
      </div>
    </Motion>

    <footer className="fl-footer">
      <img src={`${A}logo.png`} alt="여가" className="fl-flogo" />
      <span>친구 여행 조율 서비스</span>
      <Link href="/privacy">개인정보 처리 안내</Link>
    </footer>
  </Parallax>;
}
