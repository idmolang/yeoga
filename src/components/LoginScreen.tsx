// 로그인 화면 (Figma 남은 화면 v2 / 로그인 · 기본 · 초대받음 · 오류, PC 1280 + 모바일 390)
// 왼쪽(모바일은 위쪽)은 브랜드 영역, 오른쪽(모바일은 아래쪽)은 로그인 카드.
// 브랜드 영역은 640×800 도화지를 그대로 그리고, 화면 폭에 맞춰 줄여서 보여 준다.

import Link from "next/link";
import FigmaIcon from "@/components/room/desk/FigmaIcon";
import LoginButtons from "@/components/LoginButtons";

const abs = (left: number, top: number, extra: React.CSSProperties = {}): React.CSSProperties => ({ position: "absolute", left, top, ...extra });
const shadow = "0 8.84px 16.32px rgba(55,101,186,.21)";

function Metric({ label, value, style, small }: { label: string; value: string; style: React.CSSProperties; small?: boolean }) {
  return (
    <div style={{ position: "absolute", background: "rgba(255,255,255,.85)", border: ".76px solid #e1e8f6", borderRadius: small ? 7.5 : 9.88, whiteSpace: "nowrap", ...style }}>
      <p style={{ position: "absolute", left: small ? 6.35 : 8.36, top: small ? 5.2 : 6.84, fontSize: small ? 7.5 : 9.88, color: "#53627e" }}>{label}</p>
      <p style={{ position: "absolute", left: small ? 6.35 : 8.36, top: small ? 16.75 : 22.04, fontSize: small ? 13.3 : 17.48, fontWeight: 900, color: "#101a31" }}>{value}</p>
    </div>
  );
}

function PhotoPin({ name, votes, size, photo, ring, tail, left, top, tone }: { name: string; votes: string; size: number; photo: string; ring: string; tail: string; left: number; top: number; tone: string }) {
  const k = size / 95.2;
  const pill: React.CSSProperties = { position: "absolute", borderRadius: 999, boxShadow: shadow, padding: `${4.76 * k}px ${9.52 * k}px`, fontWeight: 700, lineHeight: 1.55, whiteSpace: "nowrap" };
  return (
    <div style={{ ...abs(left, top), width: size, height: size * 1.1286 }}>
      {/* eslint-disable @next/next/no-img-element -- Figma 에서 내려받은 고정 그림 */}
      <img src={tail} alt="" style={{ ...abs(size * 0.4286, size * 0.9857), width: 13.6 * k, height: 9.52 * k, transform: "rotate(180deg)" }} />
      <img src={ring} alt="" style={{ ...abs(-size * 0.2857, -size * 0.1429), width: size * 1.5714, height: size * 1.5714 }} />
      <img src={photo} alt="" width={87} height={87} style={{ ...abs(4.08 * k, 4.08 * k), width: 87.04 * k, height: 87.04 * k, borderRadius: "50%", objectFit: "cover" }} />
      {/* eslint-enable @next/next/no-img-element */}
      <span style={{ ...pill, left: 29.92 * k, top: 80.24 * k, background: "#fff", color: "#101a31", fontSize: 8.84 * k }}>{name}</span>
      <span style={{ ...pill, left: 78.88 * k, top: -4.08 * k, background: tone, color: "#fff", fontSize: 10.2 * k }}>{votes}</span>
    </div>
  );
}

function Brand({ compact }: { compact?: boolean }) {
  return (
    <div className="relative mx-auto shrink-0 overflow-visible bg-(--f-bg) lg:mx-0" style={{ width: 640, height: 800, transformOrigin: "top left" }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- Figma 에서 내려받은 고정 그림 */}
      <img src="/login/curve.svg" alt="" style={abs(32, 96, { width: 640, height: 608 })} />

      {/* 여행 대시보드 일러스트 */}
      <div style={abs(76.8, 176, { width: 472.72, height: 410.4 })}>
        <div style={abs(32.56, 68.4, { width: 422.56, height: 252.32, transform: "rotate(4deg)", borderRadius: 21.28, border: "1.52px solid #fff", background: "linear-gradient(90deg,#fff,#dce9ff)", filter: "drop-shadow(0 15.2px 15.2px rgba(36,77,155,.26))" })}>
          <div style={abs(13.68, 16.72, { width: 31.92, height: 31.92, borderRadius: 9.12, background: "#2269f2" })} />
          <p style={abs(22.8, 22.04, { fontSize: 15.2, fontWeight: 700, color: "#fff" })}>▦</p>
          <p style={abs(53.96, 14.44, { fontSize: 13.68, fontWeight: 700, color: "#101a31", whiteSpace: "nowrap" })}>우리의 부산 여행</p>
          <p style={abs(53.96, 35.72, { fontSize: 9.88, color: "#53627e", whiteSpace: "nowrap" })}>친구들과 함께 만드는 주말</p>
          <div style={abs(360.24, 17.48, { width: 45.6, height: 22.8, borderRadius: 11.4, background: "#e8f0ff" })} />
          <p style={abs(373.92, 21.28, { fontSize: 10.64, fontWeight: 700, color: "#205ab8" })}>예시</p>
          <Metric label="참여 인원" value="4명" style={{ left: 13.68, top: 61.56, width: 122.36, height: 57 }} />
          <Metric small label="날짜 후보" value="3개" style={{ left: 148.2, top: 61.56, width: 93, height: 43.32 }} />
          <Metric small label="여행지 후보" value="2곳" style={{ left: 282.72, top: 61.56, width: 93, height: 43.32 }} />
          <div style={abs(13.68, 129.2, { width: 204.44, height: 104.12, borderRadius: 10.64, background: "rgba(255,255,255,.8)", border: ".76px solid #e1e8f6" })}>
            <p style={abs(8.36, 6.84, { fontSize: 10.64, fontWeight: 700, color: "#101a31", whiteSpace: "nowrap" })}>가능한 날짜</p>
            {[["금", "4", false], ["토", "5", true], ["일", "6", true], ["월", "7", false]].map(([d, n, on], i) => (
              <div key={String(d)}>
                <p style={abs(24.32 + i * 46.76, 35.72, { fontSize: 9.88, fontWeight: 500, color: "#53627e" })}>{d}</p>
                <div style={abs(8.36 + i * 46.76, 53.96, { width: 41.04, height: 24.32, borderRadius: 5.32, background: on ? "#2269f2" : "#edf3ff" })} />
                <p style={abs(25.08 + i * 46.76, 58.52, { fontSize: 10.64, fontWeight: 700, color: on ? "#fff" : "#101a31" })}>{n}</p>
              </div>
            ))}
          </div>
          <div style={abs(226.48, 129.2, { width: 179.36, height: 104.12, borderRadius: 10.64, background: "rgba(255,255,255,.8)", border: ".76px solid #e1e8f6" })}>
            <p style={abs(8.36, 6.84, { fontSize: 10.64, fontWeight: 700, color: "#101a31", whiteSpace: "nowrap" })}>여행지 투표</p>
            <p style={abs(8.36, 26.6, { fontSize: 9.88, color: "#53627e" })}>부산</p>
            <div style={abs(8.36, 44.84, { width: 161.12, height: 4.56, borderRadius: 2.28, background: "#e2ebff" })} />
            <div style={abs(8.36, 44.84, { width: 138.32, height: 4.56, borderRadius: 2.28, background: "#5188f5" })} />
            <p style={abs(8.36, 57.76, { fontSize: 9.88, color: "#53627e" })}>경주</p>
            <div style={abs(8.36, 76, { width: 161.12, height: 4.56, borderRadius: 2.28, background: "#e2ebff" })} />
            <div style={abs(8.36, 76, { width: 56.24, height: 4.56, borderRadius: 2.28, background: "#92b5ff" })} />
          </div>
        </div>
        <div style={abs(7, 308, { width: 197.6, height: 53.96, transform: "rotate(-4deg)", borderRadius: 12.16, background: "#f9fbff", border: ".76px solid #fff", filter: "drop-shadow(0 9.88px 9.12px rgba(55,101,186,.21))" })}>
          <div style={abs(10.64, 11.4, { width: 25.84, height: 28.12, borderRadius: 7.6, background: "#eaf2ff" })} />
          <p style={abs(18.55, 17.28, { fontSize: 12.92, fontWeight: 700, color: "#258563" })}>✓</p>
          <p style={abs(45.6, 6.08, { fontSize: 12.16, fontWeight: 700, color: "#101a31", whiteSpace: "nowrap" })}>모두 되는 날</p>
          <p style={abs(45.6, 25.84, { fontSize: 9.88, color: "#53627e", whiteSpace: "nowrap" })}>12월 5일 · 부산 · 4명 가능</p>
        </div>
        <div style={abs(389, 337, { width: 51.68, height: 46.36, transform: "rotate(-12deg)", borderRadius: 12.92, background: "#eaf2ff", border: ".76px solid #fff", filter: "drop-shadow(0 7.6px 8.36px rgba(99,138,221,.27))" })}>
          {/* eslint-disable-next-line @next/next/no-img-element -- Figma 에서 내려받은 고정 그림 */}
          <img src="/login/flight.svg" alt="" style={abs(13, 10, { width: 25.36, height: 25.36, transform: "rotate(59.29deg)" })} />
        </div>
      </div>

      <PhotoPin name="부산" votes="3표" size={95.2} photo="/login/busan.png" ring="/login/ring-busan.svg" tail="/login/tail-busan.svg" left={448} top={96} tone="#2269f2" />
      <PhotoPin name="강릉" votes="1표" size={64.8} photo="/login/gangneung.png" ring="/login/ring-gangneung.svg" tail="/login/tail-gangneung.svg" left={38.4} top={496} tone="#101a31" />

      {/* 말풍선 */}
      <div style={abs(64, 112, { display: "flex", gap: 8, alignItems: "flex-start" })}>
        <span style={{ width: 27.2, height: 27.2, borderRadius: "50%", background: "#3cc48f", border: "1.6px solid #fff", color: "#fff", fontSize: 11.4, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" }}>준</span>
        <div style={{ display: "flex", flexDirection: "column", gap: 3.2 }}>
          <span style={{ fontSize: 9.6, fontWeight: 500, color: "#53627e", lineHeight: 1.55 }}>준호</span>
          <span style={{ background: "#fff", padding: "7.2px 11.2px", borderRadius: "3.2px 12.8px 12.8px 12.8px", fontSize: 12, fontWeight: 500, color: "#101a31", lineHeight: 1.55 }}>여행 가자!</span>
        </div>
      </div>
      <span style={abs(380, 540, { background: "#2269f2", padding: "7.2px 11.2px", borderRadius: "12.8px 3.2px 12.8px 12.8px", fontSize: 12, fontWeight: 500, color: "#fff", lineHeight: 1.55 })}>부산 어때?</span>

      {/* 로고·한 줄 소개 */}
      <div style={abs(40, 36, { display: "flex", alignItems: "center", gap: 10 })}>
        <span className="flex size-8 items-center justify-center rounded-[9px] bg-(--f-brand) text-white"><FigmaIcon name="plane" size={18} /></span>
        <span className="text-lg font-bold leading-[1.45] text-(--f-text)">여가</span>
      </div>
      {!compact && (
        <div style={abs(40, 706, { display: "flex", flexDirection: "column", gap: 6, whiteSpace: "nowrap" })}>
          <p className="text-lg font-bold leading-[1.45] tracking-[-0.005em] text-(--f-text)">우리, 여행 가자. 이제 진짜로.</p>
          <p className="text-sm leading-[1.6] text-(--f-sub)">링크 하나로 친구들의 날짜, 예산, 여행지를 모아요.</p>
        </div>
      )}
    </div>
  );
}

export default function LoginScreen({ next, error, ready }: { next: string; error: string; ready: boolean }) {
  const invited = next.startsWith("/t/");
  return (
    <div className="desk login-screen flex min-h-svh flex-col bg-(--f-card) text-(--f-text) lg:flex-row">
      {/* 브랜드 영역: 모바일 390×300 / 노트북 512×640 / PC 640×800 */}
      <div className="relative h-[300px] shrink-0 overflow-hidden bg-(--f-bg) lg:h-auto lg:w-1/2 lg:min-w-[512px]" aria-hidden>
        <div className="relative mx-auto h-[300px] w-[390px] lg:mx-0 lg:h-[640px] lg:w-[512px] xl:h-[800px] xl:w-[640px]">
          <div className="origin-top-left scale-[.609] lg:scale-[.8] xl:scale-100"><Brand /></div>
        </div>
      </div>

      <div className="relative z-10 -mt-px flex flex-1 items-center justify-center rounded-t-3xl bg-(--f-card) px-5 py-6 lg:mt-0 lg:rounded-none lg:px-0 lg:py-0">
        <div className="flex w-full max-w-[400px] flex-col gap-5">
          {invited && (
            <div className="flex items-center gap-3 rounded-xl bg-(--f-brand-50) px-4 py-3.5">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#ff8a6b] text-white"><FigmaIcon name="trip" size={20} /></span>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-sm font-medium leading-[1.6]">초대받은 여행이 있어요</span>
                <span className="text-xs leading-normal text-(--f-sub)">로그인하면 바로 참여할 수 있어요.</span>
              </span>
            </div>
          )}
          <h1 className="text-[28px] font-bold leading-[1.4] tracking-[-0.02em]">
            {invited ? <>로그인하고<br />여행에 참여해요</> : <>여행 얘기,<br />이번엔 끝까지 가요</>}
          </h1>
          <p className="text-sm leading-[1.6] text-(--f-sub)">카카오나 구글 계정으로 바로 시작할 수 있어요.</p>
          {error && (
            <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-(--f-err) bg-(--f-card) px-4 py-3.5 text-sm leading-[1.6] text-(--f-err)">
              {/* eslint-disable-next-line @next/next/no-img-element -- Figma 에서 내려받은 아이콘 */}
              <img src="/login/error.svg" alt="" width={20} height={20} className="mt-0.5 shrink-0" />
              <span className="min-w-0 flex-1">로그인을 마치지 못했어요. 아래 버튼을 다시 눌러 주세요.{error !== "login" && <span className="mt-1 block text-xs opacity-80">{error}</span>}</span>
            </div>
          )}
          {ready ? (
            <LoginButtons next={next} />
          ) : (
            <p role="status" className="rounded-xl bg-(--f-gray) p-4 text-sm text-(--f-sub)">로그인 연결을 준비하고 있어요. 서비스 연결 설정이 완료되면 여행을 시작할 수 있어요.</p>
          )}
          <Link href="/privacy" className="text-center text-xs font-medium leading-normal text-(--f-sub) underline">개인정보 처리 안내</Link>
        </div>
      </div>
    </div>
  );
}
