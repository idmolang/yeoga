# 사용자 피드백 5가지 반영 계획 (2026-12-05, Claude Code 작성 · 승인 대기)

> 이 문서는 계획만 담고 있다. 코드와 DB는 아직 바꾸지 않았다. 개발자가 승인하면 아래 "구현 순서"대로 묶음 단위로 진행한다.
> 측정은 2026-12-05 `main`(2c6a194)에서 코드를 읽고 `npm run build`를 돌려서 했다(빌드 통과).

---

## 0. 한눈에 보기

| 묶음 | 내용 | 키·DB 필요 |
|---|---|---|
| A | 로딩 개선: 큰 원인 3개 (메인 집계, 서버 왕복 순서, 여행방 첫 데이터) | DB 함수 1개 |
| B | 로딩 개선: 랜딩 이미지·글꼴·GSAP | 없음 |
| C | 달력 주말·공휴일 | 공공데이터포털 키 |
| D | 출발 지역 + 거리·소요 시간 | 카카오 REST API 키, DB 컬럼·테이블 |
| E | 여행지 집계 ("이번 달 많이 가는 곳") | DB 함수 |
| F | AI 추천 (Gemini) | Gemini 키, DB 테이블·함수, 약관 개정 |

E를 F보다 먼저 하는 이유: 집계 결과를 AI 입력에 넣기 때문이다. 약관·처리방침 개정은 D·F 배포 **전에** 게시해야 한다.

---

## 5. 로딩이 느린 원인 (측정 결과, 큰 것부터)

### 측정 요약

**서버 요청 순서** (요청 하나마다 Supabase까지 왕복 1번. 화살표는 앞의 응답을 기다린다는 뜻)

- 랜딩 `/` (로그인 전): proxy `auth.getUser` → layout `getUser` → page `getUser` → 랜딩. 로그인 전인데도 Auth 서버 왕복 3번.
- 메인 `/` (로그인 후): proxy `getUser` → layout `getUser` → page `getUser` → `profiles` → `listMyTrips` → `loadAttention`.
  `loadAttention`(`src/lib/attention.ts:71`)은 **내 여행방마다 `loadRoom` 전체(12개 테이블)를 다시 읽는다.** 방이 5개면 60번 요청. 이게 다 끝나야 화면이 나간다(`loading.tsx` 없음).
  화면이 뜬 뒤 브라우저에서 `AppShell`이 `listMyTrips`를 **한 번 더** 부른다(주소가 바뀔 때마다).
- 여행방 `/t/[code]`: proxy `getUser` → layout `getUser` → page `getUser` → `profiles` → `trip_preview` (5번 순서대로) → HTML 전송 → JS(약 116KB gzip) 내려받기·실행 → **그제야** `loadRoom` 12개 요청(이건 `Promise.all`로 병렬이라 괜찮음) + `listMyTrips` + Realtime 구독(테이블 11개 × 3이벤트 + trips = 34개 리스너).
- 서버에서 매번 새로 계산·조회: 캐시가 전혀 없다(`use cache`·`revalidate` 0곳, `next.config.ts` 비어 있음). 모든 페이지가 동적(ƒ). 위 요청이 새로고침마다 전부 다시 일어난다.
- 확인 필요: Vercel 함수 지역과 Supabase 지역. Vercel 기본값은 미국 동부(iad1)라서, Supabase가 서울이면 위 "순서대로 5번"이 왕복마다 약 150~200ms씩 붙어 1초 가까이 된다.

**무거운 파일** (빌드 결과 `.next/static`, gzip은 실제 전송 크기에 가까움)

| 항목 | 원본 | gzip | 어디서 |
|---|---|---|---|
| 랜딩 점 무늬 SVG 6장 (`s1/s3/s4/s6_dots`, `dots_760` 2번) | 각 434~521KB, 합 약 3MB | 각 약 95~112KB | 랜딩 6개 섹션 배경. 점 수천 개를 path 하나로 그려 브라우저가 그리는 데도 무거움 |
| `s2_map.svg` | 385KB | 71KB | 랜딩 2번 섹션 |
| 랜딩 사진 PNG 5장 | 합 약 390KB | (PNG라 거의 그대로) | `loading="lazy"` 없음 → 첫 화면에 안 보이는데도 처음부터 받음 |
| `public/landing` 전체 | 3.4MB | | |
| Google Fonts Noto Sans KR 4굵기 | 외부 CSS + 글꼴 조각들 | | `<head>`의 외부 stylesheet. 다른 도메인 2곳 연결이 필요하고 CSS가 렌더링을 막음 |
| GSAP + ScrollTrigger | 120KB | 46KB | 랜딩만. 1024px 미만에서는 아무것도 안 하는데도 받음 |
| xlsx (SheetJS) | 411KB | 139KB | `import("xlsx")`로 버튼 누를 때만 받음 → **문제 없음** |
| supabase-js | 359KB(2조각) | 96KB | 모든 로그인 화면 |

**페이지별 JS 용량** (Next 16 Turbopack 빌드는 표를 출력하지 않아서 페이지별 client-reference-manifest의 청크 합으로 계산)

| 페이지 | 원본 | gzip |
|---|---|---|
| `/` (랜딩·메인 공용) | 410KB | 125KB (GSAP 포함) |
| `/t/[code]` 여행방 | 419KB | 116KB |
| `/me` | 308KB | 84KB |
| `/login` | 291KB | 79KB |
| 공통 CSS | 82KB | |

**랜딩 애니메이션이 첫 화면을 늦추는가**: 직접 막지는 않는다. `Motion`은 서버에서 `data-m="in"`(보임)으로 그려지고, GSAP는 그 뒤에 1024px 이상에서만 숨김을 건다. 첫 글자는 `Intro`의 CSS 애니메이션(최대 수백 ms 지연)으로 나온다. 다만 GSAP 46KB를 받고 실행하는 동안 메인 스레드를 쓰고, 점 무늬 SVG 6장을 그리는 비용이 더 크다.

### 원인별 해결과 예상 효과 (큰 것부터)

| # | 원인 | 해결 | 예상 효과 |
|---|---|---|---|
| 1 | 메인: 방마다 12개 테이블 전체 조회(방 N개 → 12N 요청), 다 끝나야 화면 표시 | DB 함수 `my_attention()` 하나로 "응답 필요·확정 대기·다가오는 여행"에 필요한 숫자만 받기. `app/loading.tsx` + `<Suspense>`로 틀을 먼저 보여 주고 목록은 나중에 채움 | 요청 12N → 1. 방 5개 기준 메인 표시 1~2초 → 0.3~0.5초 예상 |
| 2 | 모든 로그인 화면: Auth 왕복 3번 + profile → 목록/preview가 순서대로 | ① `getUser`를 React `cache()`로 감싸 한 요청 안에서 1번만 ② layout·page는 `getClaims()`(JWT를 서버 안에서 검증, 왕복 없음) 사용, Auth 서버 확인은 proxy 1번만 ③ `profiles`와 `trip_preview`/`listMyTrips`를 `Promise.all`로 동시에 ④ Vercel 함수 지역을 Supabase와 같은 곳(서울이면 `icn1`)으로 | 순서대로 5번 → 2번. 지역이 다르다면 이것만으로 화면마다 0.5~1초 단축 |
| 3 | 여행방: HTML → JS → 그다음에야 데이터 요청(폭포) | 서버 페이지에서 `trip_preview`와 `loadRoom`을 동시에 받아 `initialData`로 넘기고, 브라우저는 Realtime 구독만 시작. `AppShell`의 `listMyTrips`도 서버에서 받은 값을 초기값으로 | 여행방 내용이 보이기까지 JS 다운로드·실행 시간(모바일 0.5~1.5초)만큼 단축 |
| 4 | 랜딩 점 무늬 SVG 6장(gzip 합 약 600KB, 그리기 무거움) | CSS `radial-gradient` 반복 배경으로 교체(파일 0바이트). `s2_map.svg`는 SVGO로 압축 | 랜딩 전송량 약 70% 감소, 스크롤 버벅임 감소 |
| 5 | 첫 화면 밖 이미지까지 처음부터 받음 | 2번째 섹션부터 `loading="lazy"` `decoding="async"`, 사진은 WebP로 | 첫 화면에 필요한 전송량 감소 |
| 6 | 외부 Google Fonts CSS가 렌더링을 막음 | `next/font/google`로 바꿔 우리 도메인에서 제공(자동 preload·subset, 레이아웃 흔들림 방지). 굵기도 실제 쓰는 것만 | 첫 글자 표시 0.1~0.3초 단축 |
| 7 | GSAP를 모든 폭에서 받음 | `LandingMotion`에서 `matchMedia("(min-width:1024px)")`일 때만 `import("gsap")` | 모바일 랜딩 JS 46KB(gzip) 감소 |
| 8 | 로그인 전에도 Auth 왕복 3번 | ②와 같이 해결. 쿠키가 없으면 `getUser`를 부르지 않고 바로 랜딩 | 랜딩 TTFB 단축 |
| 9 | Realtime 리스너 34개 | 당장은 두고(정확성 우선), 3번 후 체감이 남으면 trips 테이블 1개 "변경 신호" 컬럼 방식 검토 | 작음 |

### 새 기능이 로딩을 늦추지 않게 하는 규칙 (C~F 공통)

- 화면은 지금 데이터로 먼저 그린다. 추천·거리·공휴일·집계는 **화면이 뜬 뒤** 각 카드가 따로 `/api/...`를 부른다(서버 페이지에서 기다리지 않음).
- 외부 API(Gemini·카카오·공공데이터)는 페이지 렌더링 경로에서 절대 부르지 않는다. 항상 API 라우트 + 캐시.
- 카드마다 자리 크기를 고정한 스켈레톤을 둬서 채워질 때 화면이 밀리지 않게 한다.
- 공휴일은 연도별로 서버 캐시(아래 C), 추천·소요 시간은 DB에 저장한 결과를 먼저 보여 준다.
- 외부 API 대기 시간 상한: 공휴일 3초, 카카오 3초, Gemini 15초. 넘으면 실패 화면으로.

---

## 2. 달력 주말·공휴일 (묶음 C)

### 화면 흐름
- 대상 달력: 참여자 설문 날짜 달력(`ResponseForm.tsx:131`), 조율 현황 날짜 히트맵(`DeskDashboard.tsx`), 확정 화면 날짜 선택(`ConfirmForm.tsx`), 방 만들기 기간 선택(`CreateTripForm.tsx`, 달력이면).
- 토요일 숫자 파랑, 일요일·공휴일 숫자 빨강. 공휴일은 날짜 아래 작은 글씨로 이름("설날", "대체공휴일"). 칸이 좁은 모바일은 이름 대신 빨간 점 + 칸에 `title`/`aria-label`("1월 28일 설날, 공휴일").
- 색만으로 구분하지 않도록 요일 머리줄(일·월…토)도 같은 색, 스크린리더용 이름 포함.
- 공휴일을 못 받아도 주말 색은 그대로 나온다(주말은 브라우저에서 `getDay()`로 계산). 이때 안내 문구는 띄우지 않는다(조용히 실패).

### API
- 공공데이터포털 "한국천문연구원_특일 정보"(데이터 15012690), 기본 주소 `https://apis.data.go.kr/B090041/openapi/service/SpcdeInfoService`, 기능 "공휴일 정보 조회".
  - 요청: `solYear`(필수), `solMonth`(필수, 2자리), `ServiceKey`. 응답: `locdate`(20250301), `dateName`, `isHoliday`(Y/N).
  - 확인 필요: 상세 페이지에는 기능 이름(`getRestDeInfo`로 알려져 있음), JSON 응답(`_type=json`), 개발계정 일일 트래픽이 나오지 않았다. 활용신청 후 "마이페이지 > 개발계정 상세"에서 확인해 이 문서를 고친다.
  - 문서 안내: 대체공휴일은 관보 공포 이후 반영된다. 임시공휴일도 지정 뒤에야 들어오므로 캐시를 영구로 두면 안 된다.
- `solMonth` 필수라 1년 = 12번 요청. 연도 단위로 한 번에 받아 캐시한다.

### 새 API 라우트
- `GET /api/holidays?year=2027`
  - 출력: `{ year: 2027, holidays: [{ date: "2027-01-01", name: "1월1일" }, ...], source: "kasi" | "fallback" }`
  - 서버에서 12개월을 `Promise.all`로 받고, Next 캐시(`"use cache"` + `cacheLife` 7일, 또는 `fetch(..., { next: { revalidate: 604800 } })`)로 연도별 저장. 구현 전 `node_modules/next/dist/docs/`의 캐시 문서 확인.
  - 실패하면 `holidays: []`, `source: "fallback"`, 200 응답(달력은 주말만). 실패 결과는 캐시하지 않음.
  - 응답 헤더 `Cache-Control: public, s-maxage=86400, stale-while-revalidate=604800` → Vercel CDN도 캐시.
  - 로그인 필요 없음(공개 정보). proxy `matcher`에서 제외해 Auth 왕복 없게.
- 브라우저: 달력이 보여 주는 연도(최대 2개)만 요청, 같은 연도는 한 번만(모듈 변수 캐시).
- DB 변경 없음.

---

## 3. 출발 지역 + 거리·소요 시간 (묶음 D)

### 출발 위치 정하기
- 저장 단위: **방마다, 참여자마다** `members.depart_region`(17개 시·도 이름 중 하나). 다음 방에서 기본값으로 쓰도록 `profiles.home_region`도 둔다(선택).
- 화면: 참여자 설문 마지막 단계(출발 시간대) 위에 "어디서 출발하세요?" 시·도 선택(버튼 17개 또는 select). 완료 화면·"내 응답 고치기"에서 바꿀 수 있음. 응답하지 않아도 거리 카드에서 바로 고를 수 있게 같은 선택기를 둔다.
- "내 위치로 찾기" 버튼:
  1. 누를 때만 `navigator.geolocation.getCurrentPosition` 호출(페이지 열 때 자동 요청 안 함).
  2. 받은 좌표로 **브라우저 안에서** 17개 시·도 대표 좌표와 직선 거리를 계산해 가장 가까운 곳을 선택만 한다.
  3. 좌표는 변수에서 바로 버리고, 서버·DB·로그·분석 도구 어디에도 보내지 않는다. 저장되는 건 사용자가 "저장"을 누른 시·도 이름뿐.
  4. 거부·실패 시 "위치를 확인하지 못했어요. 목록에서 골라 주세요." 문구, 선택기는 그대로.
  5. 버튼 옆 안내: "위치는 가까운 지역을 고르는 데만 쓰고 저장하지 않아요."
- 시·도 대표 좌표: 각 시·도청 소재지 좌표를 코드에 상수로(`src/data/regions.ts`). 외부 호출 없음.

### 여행지 좌표
- 카카오 로컬 API "키워드로 장소 검색" `GET https://dapi.kakao.com/v2/local/search/keyword.json?query=부산`, 헤더 `Authorization: KakaoAK {REST API 키}`. 응답 `documents[].x`(경도), `y`(위도).
  - 무료 일 100,000건(카카오맵 API는 개발자 계정의 **첫 번째로 활성화한 앱**에만 무료 쿼터). 초과 2원/건.
  - "부산" 같은 지역명은 장소 검색 첫 결과가 엉뚱할 수 있다 → 기존 `destinations.json` 20곳은 좌표를 직접 넣고, 그 밖의 이름만 카카오로 찾는다. 카카오 결과는 `category_group_code`가 없는 행정구역 결과·국내 좌표 범위(위도 33~39, 경도 124~132)만 받아들인다.
  - 한 번 찾은 좌표는 `places` 테이블에 저장해 다시 부르지 않는다.
- 해외 여행방: 카카오는 국내 전용이라 거리·소요 시간 카드를 숨긴다(또는 "해외 여행은 거리 표시를 지원하지 않아요").

### 거리·소요 시간
- 거리: 시·도 대표 좌표 ↔ 여행지 좌표 직선 거리(하버사인 공식), "직선 약 320km"로 표시. 계산은 서버·브라우저 어디서든 가능(공개 좌표라 개인정보 아님).
- 소요 시간 (공식 문서 확인 결과):
  - **자동차**: 카카오모빌리티 "자동차 길찾기" `GET https://apis-navi.kakaomobility.com/v1/directions?origin={경도},{위도}&destination={경도},{위도}`, 헤더 `Authorization: KakaoAK {카카오 REST API 키}`. 응답 `routes[0].summary.duration`(초), `distance`(m). 무료 일 10,000건, 초과 8원/건.
  - **대중교통**: 카카오맵 "대중교통 경로 조회" `GET https://dapi.kakao.com/v2/routing/publictraffic` (같은 REST 키), 응답 `totalTime`(초). 무료 일 **1,000건**, 초과 10원/건. (이 부분은 문서 요약으로 확인. 앱에서 사용 설정이 따로 필요한지 콘솔에서 확인)
  - 제안: **자동차를 기본으로 보여 주고**, 대중교통은 캐시에 있으면 함께, 없으면 "대중교통 시간 보기" 버튼을 눌렀을 때만 조회. 이유: 대중교통 무료 한도가 10배 적고, 국내 친구 여행은 자차·렌터카 비중이 크며, 실제 기차·버스 시간표와 차이가 커서 "참고용"이 맞다.
  - 표시 예: "서울에서 자동차로 약 4시간 20분 · 직선 약 320km" + 작은 글씨 "카카오 길찾기 기준, 출발 시각·교통 상황에 따라 달라요".
- 캐시: 출발지가 시·도 대표점이라 조합이 17 × 여행지 수로 한정된다 → `route_cache`에 30일 저장. 실제 API 호출은 거의 처음 한 번뿐.
- 화면: 조율 현황의 여행지 투표 카드·AI 추천 카드·확정된 여행지 요약에 한 줄씩. 참여자별 출발 지역이 다르면 "참여자 출발지별" 접힌 목록(지역 이름과 시간만, 사람 이름은 방 안에서만 보임).

### 새 API 라우트
- `POST /api/route` (로그인 + 방 참여자만)
  - 입력: `{ tripId, from: "서울특별시", to: "부산", mode: "car" | "transit" }`
  - 출력: `{ from, to, mode, distanceKm, durationMin | null, source: "cache" | "kakao" | "straight", fetchedAt }`
  - 순서: 참여자 확인(로그인 사용자 세션으로 `trips` 조회) → `route_cache` 조회 → 없으면 `places`에서 좌표(없으면 카카오 장소 검색 후 저장) → 카카오 길찾기 → 비밀 키 클라이언트로 `save_route` 저장. 카카오 실패 시 `durationMin: null`, 직선 거리만.
- `POST /api/route/batch`(선택): 카드 하나에 여행지 3곳을 한 번에. 입력 `{ tripId, from, to: string[] }`.
- 키는 `KAKAO_REST_API_KEY`(서버 전용). 브라우저에는 지도 SDK를 넣지 않는다(지도 그림이 필요하지 않음 → JS 0KB 추가).

---

## 4. 여행지 집계 (묶음 E)

### 무엇을 세나
- **확정된 여행방(`status='confirmed'`)의 여행지**, 여행 시작일(`start_date`) 기준 이번 달. "가는 여행지"라는 문구와 맞고, 투표·후보는 장난 입력이 섞이기 쉬워서 뺀다.
- 한 방 = 1건(참여 인원 수로 곱하지 않음). 국내 방만.
- 여행지 이름 정리: 앞뒤 공백 제거, `destinations.json` 이름과 별칭 표(예: "제주도" → "제주")로 묶음.

### 표시하지 않는 기준 (제안)
- 여행지별로 **확정 방 5건 이상, 그리고 방장이 서로 다른 사람 3명 이상**일 때만 그 여행지를 결과에 넣는다(한 사람이 방을 여러 개 만들어 순위를 움직이거나, 적은 숫자로 특정 모임이 드러나는 것 방지).
- 기준을 넘는 여행지가 **3곳 미만이면 카드 자체를 숨긴다.**
- 숫자는 그대로 "12건"으로 보여 주되, 5~9건은 "5건 이상"으로 뭉뚱그리는 방식도 가능(선택).
- 이번 달이 기준 미달이면 "지난 3개월" 집계로 대체하고 문구도 "최근 3개월 많이 간 곳"으로 바꾼다.

### RLS를 지키는 방법
- 다른 방 데이터를 읽어야 하므로 **표에 직접 읽기 권한을 주지 않고**, `security definer` 함수 `popular_destinations()`가 **집계 결과(여행지 이름, 건수)만** 돌려준다. 방 id·사용자 id·날짜 원본은 함수 밖으로 나가지 않는다.
- 함수는 `search_path`를 고정하고, `anon` 실행 권한을 막고 `authenticated`만 실행.
- 결과는 서버 라우트에서 1시간 캐시(모든 사용자 같은 값) → DB 부하 없음.

### 화면
- 방 만들기(`/new`)에서 "여행지 미정"을 골랐을 때, 조율 현황의 "여행지 추천" 카드 위에 작은 줄: "이번 달 많이 가는 여행지예요 · 부산 12건 · 제주 9건 · 강릉 6건".
- 각 항목을 누르면(방장이고 후보 추가가 가능할 때) 후보에 올리기.

### AI 입력에 넣는 법
- 프롬프트의 `popular_this_month` 필드에 `[{ "name": "부산", "trips": 12 }, ...]`를 넣고, 지시문에 "참고만 하라, 조건이 맞지 않으면 추천하지 마라"를 둔다. 기준 미달이면 빈 배열.
- 집계가 바뀌면 AI 결과 재사용 키(input_hash)가 바뀌므로, 월 단위로만 반영되게 **월 이름 + 상위 5개 이름**만 해시에 넣는다(숫자 변동으로 매번 새 호출이 나지 않게).

### 새 API 라우트
- `GET /api/popular?month=2027-01` (로그인 필요)
  - 출력: `{ month: "2027-01", scope: "month" | "3months", items: [{ name: "부산", trips: 12 }] }` (기준 미달이면 `items: []`)

---

## 1. AI 추천 (묶음 F)

### 모델과 무료 한도 (공식 문서 확인 결과, 2026-12-05)
- `ai.google.dev/gemini-api/docs/*`는 현재 `aistudio.google.com/docs/*`로 옮겨져 있다.
- 무료 등급 텍스트 모델 중 가볍고 싼 것: **`gemini-3.1-flash-lite`** (대안 `gemini-2.5-flash-lite`). 둘 다 가격표에서 무료 등급 입력·출력 "Free of charge".
- **분당·일당 요청 수는 공식 문서에 숫자로 나오지 않는다.** rate-limits 문서 원문: "Rate limits depend on a variety of factors (such as your usage tier) and can be viewed in Google AI Studio." → 키 발급 후 `https://aistudio.google.com/rate-limit`에서 이 프로젝트의 RPM·RPD를 직접 확인해 이 문서와 환경변수(`GEMINI_DAILY_LIMIT`)에 적는다.
- 문서에 있는 것: "Rate limits are applied per project, not per API key. Requests per day (RPD) quotas reset at midnight Pacific time." (한국 시간 오후 4시 또는 5시 초기화)
- **무료 등급 데이터 처리**: 가격표 원문 무료 등급 "Content used to improve our products", 유료 등급 "Content **not** used to improve our products". → 무료 등급에서는 보낸 내용이 Google 제품 개선에 쓰일 수 있다. 그래서 개인정보를 보내지 않는 원칙이 더 중요하고, 처리방침에 적어야 한다.
- 구조화 JSON 출력(`responseMimeType: "application/json"` + `responseSchema`) 지원 여부는 이번에 읽은 문서에서 확인되지 않았다 → 구현 때 API 문서에서 확인. 지원하지 않으면 "JSON만 출력" 지시 + 서버에서 파싱·검증.
- 모델 이름은 `GEMINI_MODEL` 환경변수로 두어 코드 수정 없이 바꿀 수 있게.

### 보내는 것 / 보내지 않는 것
- 보냄: 국내/해외, 여행 가능 기간(가장 많이 겹친 날짜 구간과 박 수), 1인 예산 구간(예: "15~25만 원"), 스타일 집계(예: 맛집 3, 휴식 2), 후보 여행지 이름과 득표 수, 참여자 출발 지역(시·도 이름별 인원, 예: 서울 2·대전 1), 이번 달 인기 여행지 집계, 추천 수.
- 보내지 않음: 여행방 이름(사용자가 자유 입력이라 실명·학교명 등이 들어갈 수 있음), 참여자 이름·닉네임·프로필 사진·이메일·사용자 id·방 id·초대 코드, 일정·준비물·지출 내용, 자유 입력 메모.
- 후보 여행지 이름도 자유 입력이므로 서버에서 30자 제한·숫자/이메일/전화번호 형식이면 제외.

### 호출 제한과 재사용
- 입력값(위 "보냄" 항목)을 정렬한 JSON의 SHA-256 = `input_hash`. 같은 방·같은 해시가 저장돼 있으면 Gemini를 부르지 않고 저장 결과를 보여 준다.
- 방당 제한: **하루 3번, 전체 10번**(DB 함수에서 강제). "다시 추천받기" 버튼은 조건이 바뀌었을 때만 활성화.
- 서비스 전체 제한: 하루 `GEMINI_DAILY_LIMIT`의 80%까지만 호출(무료 한도 소진 방지). DB `ai_calls` 표의 오늘 건수로 확인.
- 누가 언제 불렀는지는 방 id·시각만 남긴다(사용자 id 안 남김, 프롬프트 원문 저장 안 함).

### 화면 흐름
- 위치: 조율 현황의 "여행지 추천" 카드(`Dashboard.tsx`의 F-07 자리). 여행지가 정해진 방에는 없음.
- 처음: 응답이 2명 이상 모이면 카드에 기존 규칙 추천 대신 "AI로 추천받기" 버튼 + 안내("여행 조건만 보내고 이름 같은 개인정보는 보내지 않아요"). 저장된 결과가 있으면 바로 표시.
  - 자동 호출하지 않는 이유: 페이지 열 때마다 무료 한도를 쓰지 않게, 화면 표시를 늦추지 않게.
- 불러오는 중: 카드 크기 그대로 스켈레톤 3줄 + "조건에 맞는 여행지를 찾는 중이에요".
- 결과: 카드마다 `AiBadge`(이미 있음, `src/components/ai/AiBadge.tsx`) "AI 추천" 표시, 여행지 이름, 추천 이유 2개, 대략 1인 비용 구간(예산 구간 안에서만, "대략"), 거리·소요 시간(묶음 D, 따로 채워짐), "후보에 올리기" 버튼(방장).
  카드 아래 고정 문구: "AI가 만든 추천이라 틀릴 수 있어요. 영업시간·가격은 직접 확인해 주세요."
- 오류·한도 초과:
  - 방 한도 초과: "오늘 이 방의 AI 추천을 모두 썼어요. 내일 다시 받을 수 있어요." + 저장된 마지막 결과.
  - 서비스 한도 초과(Gemini 429 또는 자체 한도): "지금은 AI 추천을 쓰는 사람이 많아요. 잠시 후 다시 시도해 주세요." + **기존 규칙 추천을 "기본 추천" 이름으로 보여 줌**(배지 없음).
  - 오류·시간 초과·검증 실패: "추천을 만들지 못했어요." + 다시 시도 버튼 + 기본 추천.
  - 키 미설정(개발 환경): 버튼 숨기고 기본 추천만.

### 결과 검증 (지어내기 방지)
- 서버에서 스키마 검증: 이름 1~30자, 이유 2개 각 60자 이하, 비용은 예산 구간의 최소·최대 안 정수, 개수 3.
- 이유 문장에 시각(`\d{1,2}시`, `\d{1,2}:\d{2}`)·원 단위 금액·전화번호·URL이 있으면 그 추천을 빼거나 이유를 비움.
- 국내 방인데 해외 지명 → 제외(국내면 묶음 D 좌표 조회가 국내 범위가 아닐 때 제외).
- 검증 통과가 2개 미만이면 오류로 처리하고 기본 추천.

### AI 프롬프트 초안

시스템 지시:
```
너는 한국 친구 모임의 여행지를 고르는 도우미다.
입력 JSON의 조건에 맞는 여행지 3곳을 추천한다.
규칙:
- region이 "domestic"이면 대한민국 안의 시·군 단위 여행지만, "overseas"면 해외 도시만 추천한다.
- 추천 이유는 입력에 있는 조건(기간, 예산 구간, 스타일, 출발 지역, 후보·득표)과 그 지역의 일반적인 특징만으로 쓴다.
- 영업시간, 입장료, 특정 가게·숙소 이름, 가격, 전화번호, 주소, 날짜별 행사 정보는 절대 쓰지 않는다.
- est_cost_min, est_cost_max는 1인 비용의 대략 범위이며 반드시 budget_range 안의 값이다. 모르면 budget_range를 그대로 쓴다.
- 후보(candidates)가 조건에 잘 맞으면 우선 포함하고, from_candidates를 true로 한다.
- popular_this_month는 참고만 한다. 조건에 맞지 않으면 무시한다.
- 출발 지역에서 nights 안에 다녀오기 어려운 곳은 추천하지 않는다.
- 아래 형식의 JSON만 출력한다. 다른 글을 쓰지 않는다.
{"items":[{"name":"","reasons":["",""],"est_cost_min":0,"est_cost_max":0,"from_candidates":false}]}
```

사용자 입력(예):
```json
{
  "region": "domestic",
  "period": { "start": "2027-01-15", "end": "2027-01-17", "nights": 2, "month": 1 },
  "budget_range": { "min": 150000, "max": 250000, "unit": "KRW_per_person" },
  "styles": { "food": 3, "relax": 2, "activity": 1 },
  "people": 4,
  "depart_regions": { "서울특별시": 3, "대전광역시": 1 },
  "candidates": [{ "name": "강릉", "votes": 2 }, { "name": "여수", "votes": 1 }],
  "popular_this_month": [{ "name": "부산", "trips": 12 }, { "name": "제주", "trips": 9 }],
  "count": 3
}
```
설정: `temperature` 0.4, 최대 출력 토큰 600, 시간 제한 15초.

### 새 API 라우트
- `POST /api/recommend` (로그인 + 방 참여자)
  - 입력: `{ tripId, force?: boolean }` (조건은 서버가 DB에서 직접 계산. 브라우저가 보낸 조건을 믿지 않음)
  - 순서: `getUser()` → 사용자 세션으로 방 데이터 조회(보이면 참여자) → 저장된 같은 `input_hash` 결과가 있으면 반환 → 비밀 키 클라이언트로 `claim_ai_call` → Gemini → 검증 → 비밀 키 클라이언트로 `save_ai_recommendation`.
  - 출력 성공: `{ status: "ok", source: "cache" | "ai", items: [{ name, reasons[], estCostMin, estCostMax, fromCandidates }], createdAt, remainingToday }`
  - 출력 실패: `{ status: "limit_room" | "limit_service" | "error", fallback: [기존 규칙 추천], lastResult?: {...} }` (HTTP 200, 화면이 상태별 문구를 고름)
- `GET /api/recommend?tripId=` : 저장된 마지막 결과만(호출 없음). 카드가 처음 열릴 때 사용.

---

## DB 변경 SQL 초안 (Supabase SQL Editor에서 묶음별로 실행)

> 원칙: `create ... if not exists` / `add column if not exists` / `create or replace`만 쓴다. 기존 데이터를 지우거나 바꾸는 문장(`delete`, `update`, `drop table`, `truncate`, `alter ... type`)은 없다. 정책 교체를 위한 `drop policy if exists`는 **새로 만드는 표의 정책**에만 쓴다.
> 실행 뒤 각 묶음 아래 확인용 `select`를 돌린다. 구현 때 `supabase/migrations/`에도 같은 파일을 남긴다.

> **결정 (2026-12-05): 공용 데이터는 서버만 쓴다.** AI 결과(`ai_recommendations`), 호출 기록(`ai_calls`), 여행지 좌표(`places`), 경로(`route_cache`)를 쓰는 함수 `save_route`, `save_ai_recommendation`, `claim_ai_call`은 `anon`·`authenticated` 실행 권한을 막고, 서버 라우트에서 서버 전용 환경변수 `SUPABASE_SECRET_KEY`(`NEXT_PUBLIC_` 없음, 서버 코드에서만 import)로 만든 클라이언트로만 부른다. 이 키는 `service_role` 권한이다.
> 비밀 키로 부르면 `auth.uid()`가 비어 있어 함수 안의 `is_member(p_trip)`가 항상 실패한다. 그래서 **참여자 확인은 서버 라우트가 먼저** 한다: 로그인 사용자의 세션 클라이언트(`getUser()`로 확인)로 `trips`를 `id`로 조회해 행이 보이면 참여자(RLS가 참여한 방만 보여 줌). 확인을 통과한 뒤에만 비밀 키 클라이언트로 함수를 부른다. 함수 안에서는 참여자 확인을 빼고, 방이 실제로 있는지와 값 범위만 검사한다.
> 비밀 키 클라이언트는 `src/lib/supabase/admin.ts` 한 곳에서만 만들고, 그 파일 맨 위에 `import "server-only"`를 둬서 브라우저 코드에 섞이면 빌드가 실패하게 한다. 읽기(`select`)는 지금처럼 로그인 사용자 세션으로 RLS를 거친다.

### 묶음 A — 메인 요약 함수 (구현됨: `supabase/batch_a.sql`)

- `my_attention()`: 내가 참여한 방마다 참여자 `[{user_id, display_name}]`, 응답 `[{user_id, available_dates}]`, 할 일 완료·전체 개수를 돌려준다.
- **security invoker**(부른 사람 권한)라 RLS를 우회하지 않는다. 로그인 사용자가 참여한 방만 나온다.
- 실행 권한은 `authenticated`만. 확인 select는 파일 맨 아래.
- 앱은 함수가 없으면 예전 방식(방마다 전체 조회)으로 동작한다.

### 묶음 D — 출발 지역, 장소 좌표, 경로 캐시

```sql
-- 1) 참여자별 출발 지역 (시·도 이름만)
alter table public.members add column if not exists depart_region text
  check (depart_region is null or depart_region in (
    '서울특별시','부산광역시','대구광역시','인천광역시','광주광역시','대전광역시','울산광역시','세종특별자치시',
    '경기도','강원특별자치도','충청북도','충청남도','전북특별자치도','전라남도','경상북도','경상남도','제주특별자치도'));
grant update (depart_region) on public.members to authenticated;  -- 기존 "내 이름 수정" 정책(본인 행만)이 그대로 적용

-- 2) (선택) 다음 방 기본값
alter table public.profiles add column if not exists home_region text
  check (home_region is null or char_length(home_region) <= 10);
grant update (home_region) on public.profiles to authenticated;

-- 3) 여행지 좌표 (공개 지명 좌표, 개인정보 아님)
create table if not exists public.places (
  name text primary key check (char_length(name) between 1 and 30),
  lat double precision not null check (lat between 33 and 39),
  lng double precision not null check (lng between 124 and 132),
  source text not null default 'kakao' check (source in ('kakao', 'manual')),
  updated_at timestamptz not null default now()
);
alter table public.places enable row level security;
drop policy if exists "places: 로그인 사용자 읽기" on public.places;
create policy "places: 로그인 사용자 읽기" on public.places for select to authenticated using (true);
-- 쓰기 정책 없음: 아래 함수로만 쓴다

-- 4) 시·도 → 여행지 이동 시간 캐시
create table if not exists public.route_cache (
  from_region text not null,
  to_place text not null references public.places (name) on delete cascade,
  mode text not null check (mode in ('car', 'transit')),
  distance_m int,
  duration_s int,
  fetched_at timestamptz not null default now(),
  primary key (from_region, to_place, mode)
);
alter table public.route_cache enable row level security;
drop policy if exists "route_cache: 로그인 사용자 읽기" on public.route_cache;
create policy "route_cache: 로그인 사용자 읽기" on public.route_cache for select to authenticated using (true);

-- 5) 서버 라우트(비밀 키)만 부르는 저장 함수. 참여자 확인은 라우트가 먼저 했다.
--    places·route_cache 는 모든 방이 같이 쓰는 표라 값 범위를 여기서 한 번 더 검사한다.
create or replace function public.save_route(
  p_place text, p_lat double precision, p_lng double precision,
  p_from text, p_mode text, p_distance int, p_duration int
) returns void language plpgsql security definer set search_path = public as $$
begin
  if p_distance is not null and (p_distance < 0 or p_distance > 2000000) then raise exception 'bad distance'; end if;
  if p_duration is not null and (p_duration < 0 or p_duration > 172800) then raise exception 'bad duration'; end if;
  insert into places (name, lat, lng) values (p_place, p_lat, p_lng)
    on conflict (name) do nothing;
  insert into route_cache (from_region, to_place, mode, distance_m, duration_s)
    values (p_from, p_place, p_mode, p_distance, p_duration)
    on conflict (from_region, to_place, mode)
    do update set distance_m = excluded.distance_m, duration_s = excluded.duration_s, fetched_at = now();
end $$;
revoke execute on function public.save_route(text, double precision, double precision, text, text, int, int) from public, anon, authenticated;
grant execute on function public.save_route(text, double precision, double precision, text, text, int, int) to service_role;
```
확인:
```sql
select column_name, data_type from information_schema.columns
  where table_schema = 'public' and table_name in ('members', 'profiles') and column_name in ('depart_region', 'home_region');
select tablename, rowsecurity from pg_tables where schemaname = 'public' and tablename in ('places', 'route_cache');
select tablename, policyname, cmd from pg_policies where tablename in ('places', 'route_cache');
select count(*) from public.members where depart_region is not null;  -- 처음엔 0
-- save_route: authenticated false, service_role true 여야 한다
select has_function_privilege('authenticated', 'public.save_route(text, double precision, double precision, text, text, int, int)', 'execute') as authenticated_can_run,
       has_function_privilege('service_role', 'public.save_route(text, double precision, double precision, text, text, int, int)', 'execute') as service_role_can_run;
```

### 묶음 E — 여행지 집계

```sql
create or replace function public.popular_destinations(p_from date, p_to date)
returns table (name text, trips int)
language sql stable security definer set search_path = public as $$
  select trim(t.destination) as name, count(*)::int as trips
  from trips t
  where t.status = 'confirmed'
    and t.region = 'domestic'
    and t.destination is not null
    and t.start_date >= p_from and t.start_date < p_to
    and p_to - p_from <= 100                       -- 너무 넓은 기간 요청 막기
  group by trim(t.destination)
  having count(*) >= 5                             -- 5건 이상
     and count(distinct t.host_id) >= 3            -- 서로 다른 방장 3명 이상
  order by trips desc, name
  limit 10;
$$;
revoke execute on function public.popular_destinations(date, date) from public, anon;
grant execute on function public.popular_destinations(date, date) to authenticated;
```
확인:
```sql
select proname, prosecdef, proconfig from pg_proc where proname = 'popular_destinations';
select * from public.popular_destinations(date_trunc('month', now())::date, (date_trunc('month', now()) + interval '1 month')::date);
-- 기준을 빼고 실제 분포만 보기 (개발자 확인용, 화면에는 안 씀)
select trim(destination), count(*), count(distinct host_id) from public.trips
  where status = 'confirmed' and destination is not null group by 1 order by 2 desc limit 20;
```
("3곳 미만이면 숨김"은 서버 라우트에서 판단.)

### 묶음 F — AI 추천 저장·호출 제한

```sql
create table if not exists public.ai_recommendations (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  input_hash text not null check (char_length(input_hash) = 64),
  model text not null,
  result jsonb not null,
  created_at timestamptz not null default now(),
  unique (trip_id, input_hash)
);
alter table public.ai_recommendations enable row level security;
drop policy if exists "ai_recommendations: 참여자 읽기" on public.ai_recommendations;
create policy "ai_recommendations: 참여자 읽기" on public.ai_recommendations
  for select to authenticated using (public.is_member(trip_id));

-- 호출 기록: 방 id·시각만 (사용자 id·프롬프트 원문 없음)
create table if not exists public.ai_calls (
  id bigint generated always as identity primary key,
  trip_id uuid not null references public.trips (id) on delete cascade,
  called_at timestamptz not null default now()
);
create index if not exists ai_calls_trip_time on public.ai_calls (trip_id, called_at);
create index if not exists ai_calls_time on public.ai_calls (called_at);
alter table public.ai_calls enable row level security;  -- 정책 없음 = 직접 읽기·쓰기 불가

-- 호출 전에 한도 확인 + 기록. true 면 Gemini 를 불러도 된다
create or replace function public.claim_ai_call(p_trip uuid, p_service_daily_limit int)
returns boolean language plpgsql security definer set search_path = public as $$
declare v_today int; v_total int; v_service int;
begin
  -- 비밀 키로만 불린다. 참여자 확인은 서버 라우트가 로그인 사용자 기준으로 먼저 했다.
  if not exists (select 1 from trips where id = p_trip) then raise exception 'no trip'; end if;
  perform pg_advisory_xact_lock(hashtext(p_trip::text));
  select count(*) filter (where called_at >= now() - interval '1 day'), count(*)
    into v_today, v_total from ai_calls where trip_id = p_trip;
  if v_today >= 3 or v_total >= 10 then return false; end if;
  -- Gemini 일일 한도는 태평양 시간 자정 초기화
  select count(*) into v_service from ai_calls
    where called_at >= date_trunc('day', now() at time zone 'America/Los_Angeles') at time zone 'America/Los_Angeles';
  if v_service >= floor(p_service_daily_limit * 0.8) then return false; end if;
  insert into ai_calls (trip_id) values (p_trip);
  return true;
end $$;

create or replace function public.save_ai_recommendation(p_trip uuid, p_hash text, p_model text, p_result jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  -- 비밀 키로만 불린다. 참여자 확인·결과 검증은 서버 라우트가 먼저 했다.
  if not exists (select 1 from trips where id = p_trip) then raise exception 'no trip'; end if;
  insert into ai_recommendations (trip_id, input_hash, model, result)
    values (p_trip, p_hash, p_model, p_result)
    on conflict (trip_id, input_hash) do update set result = excluded.result, model = excluded.model, created_at = now();
end $$;

revoke execute on function public.claim_ai_call(uuid, int) from public, anon, authenticated;
revoke execute on function public.save_ai_recommendation(uuid, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.claim_ai_call(uuid, int) to service_role;
grant execute on function public.save_ai_recommendation(uuid, text, text, jsonb) to service_role;

-- ai_calls 90일 보관: 매일 03:17(UTC) 90일 지난 호출 기록을 자동 삭제 (Supabase pg_cron)
-- pg_cron 은 대시보드 Integrations > Cron 에서 켜거나 아래 문장으로 켠다.
create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule(
  'ai-calls-90d',            -- 같은 이름으로 다시 실행하면 기존 작업을 덮어쓴다
  '17 3 * * *',
  $$delete from public.ai_calls where called_at < now() - interval '90 days'$$
);
```
(이 `delete`는 기존 데이터를 바꾸는 문장이 아니라 처리방침의 "90일 보관"을 지키기 위한 예약 작업이다. 만든 첫날에는 지울 행이 없다.)
확인:
```sql
select tablename, rowsecurity from pg_tables where schemaname = 'public' and tablename in ('ai_recommendations', 'ai_calls');
select tablename, policyname, cmd from pg_policies where tablename in ('ai_recommendations', 'ai_calls');
select proname, prosecdef from pg_proc where proname in ('claim_ai_call', 'save_ai_recommendation');
select count(*) from public.ai_calls where called_at > now() - interval '1 day';
-- 저장 함수: authenticated false, service_role true 여야 한다
select p.proname,
       has_function_privilege('authenticated', p.oid, 'execute') as authenticated_can_run,
       has_function_privilege('service_role', p.oid, 'execute') as service_role_can_run
from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in ('claim_ai_call', 'save_ai_recommendation', 'save_route');
-- 90일 삭제 예약 작업이 있는지, 최근 실행 결과
select jobid, jobname, schedule, command, active from cron.job where jobname = 'ai-calls-90d';
select status, return_message, start_time from cron.job_run_details
  where jobid = (select jobid from cron.job where jobname = 'ai-calls-90d') order by start_time desc limit 5;
```

공용 데이터 위험과 결정: `places`·`route_cache`는 **모든 방이 같이 쓰는 표**다. 저장 함수를 `authenticated`에 열어 두면 어떤 참여자든 API를 거치지 않고 함수를 직접 불러 엉터리 좌표·소요 시간을 넣을 수 있고, 그 값이 **다른 방의 거리·소요 시간 표시에도 그대로 퍼진다.** `ai_recommendations`·`ai_calls`도 직접 부르면 방 한도 기록을 조작할 수 있다. 그래서 위 "결정"대로 `save_route`, `save_ai_recommendation`, `claim_ai_call`은 `authenticated` 실행 권한을 막고(`service_role`만), 서버 라우트가 로그인 사용자 기준으로 참여자를 확인한 뒤 `SUPABASE_SECRET_KEY` 클라이언트로만 부른다.

---

## 새 API 라우트 목록 (요약)

| 라우트 | 로그인 | 입력 | 출력 | 외부 호출·캐시 |
|---|---|---|---|---|
| `GET /api/holidays?year=` | 불필요 | year | `{ year, holidays[{date,name}], source }` | 공공데이터 12회/연, 서버 7일 캐시 + CDN |
| `POST /api/route` | 참여자 | `{ tripId, from, to, mode }` | `{ distanceKm, durationMin, source }` | 카카오 장소·길찾기, DB 30일 캐시 |
| `GET /api/popular?month=` | 필요 | month | `{ month, scope, items[{name,trips}] }` | DB 함수, 서버 1시간 캐시 |
| `GET /api/recommend?tripId=` | 참여자 | tripId | 저장된 마지막 결과 | 없음 |
| `POST /api/recommend` | 참여자 | `{ tripId, force? }` | `{ status, items | fallback, remainingToday }` | Gemini, DB 저장·재사용 |

모든 라우트: 입력 검사, 외부 오류 메시지를 화면에 그대로 내보내지 않음, 키는 서버 환경변수에서만 읽음.

## 환경변수 (모두 서버 전용, `NEXT_PUBLIC_` 아님)

| 이름 | 용도 |
|---|---|
| `GEMINI_API_KEY` | Gemini |
| `GEMINI_MODEL` | 예: `gemini-3.1-flash-lite` |
| `GEMINI_DAILY_LIMIT` | AI Studio에서 확인한 RPD |
| `KASI_SERVICE_KEY` | 공공데이터포털 인증키(Decoding 값) |
| `KAKAO_REST_API_KEY` | 카카오 장소 검색·자동차 길찾기·대중교통 |
| `SUPABASE_SECRET_KEY` | 공용 데이터(AI 결과·호출 기록·여행지 좌표·경로) 저장 함수를 서버 라우트에서만 부를 때. 묶음 D부터 사용(A·B·C에서는 쓰지 않음) |

---

## 이용약관·개인정보 처리방침에 넣을 항목

개인정보 처리방침 (`/privacy`, `PrivacyPanel`)
1. 수집 항목 추가: 여행방별 **출발 지역(시·도 이름)**, (선택 시) 기본 출발 지역. 목적: 여행지까지 거리·소요 시간 안내, 추천 조건. 보유: 여행방 삭제·탈퇴 시까지(기존 방 데이터와 같게).
2. **브라우저 위치 권한**: "내 위치로 찾기"를 누를 때만 요청, 좌표는 기기 안에서 가까운 시·도를 고르는 데만 쓰고 서버로 보내거나 저장하지 않음, 거부해도 직접 선택 가능. (좌표를 처리하지 않으므로 위치정보사업·위치기반서비스 신고 대상인지 개발자가 확인 — 저장·전송하지 않는 구조라는 점을 명시)
3. **AI 추천(Google Gemini API)**: 보내는 정보(여행 시기, 예산 구간, 스타일 집계, 후보 여행지와 득표, 출발 지역별 인원, 인기 여행지 집계)와 보내지 않는 정보(이름·이메일·사용자 ID·방 이름 등). 무료 등급 이용으로 **Google이 보낸 내용을 서비스 개선에 사용할 수 있음**을 명시. 추천 결과는 여행방에 저장, 방 삭제 시 함께 삭제.
4. **처리 위탁·국외 이전 추가**: Google LLC(미국, Gemini API — 위 3번 항목), 주식회사 카카오(국내, 여행지 이름·시·도 대표 좌표로 경로 조회, 개인정보 없음), 한국천문연구원(공휴일 조회, 개인정보 없음). 국외 이전 표에 이전 국가·일시(추천 요청 시)·방법(HTTPS)·보유 기간(Google 정책)·거부 방법(AI 추천을 누르지 않으면 이전 없음).
5. **통계(집계) 데이터**: 확정된 여행의 여행지·시기를 개인·여행방을 알아볼 수 없는 건수로 집계해 추천·안내에 사용, 최소 건수 미만은 표시하지 않음.
6. 호출 기록: AI 추천 호출 시각·여행방 기준 횟수만 기록(한도 관리), 사용자 식별 정보 없음, **90일 보관 후 매일 자동 삭제**(DB 예약 작업 `ai-calls-90d`). 예약 작업을 켜지 못하면 문구를 "여행방 삭제 시 함께 삭제"로 바꾼다(`ai_calls`는 방 삭제 시 cascade로 지워짐).
7. 시행일·변경 이력.

이용약관 (없다면 새로 게시, 있다면 개정)
1. AI 추천은 참고용이며 정확성을 보장하지 않음, 영업시간·가격·운영 여부는 이용자가 확인.
2. 거리·소요 시간은 시·도 대표 지점 기준 추정값(카카오 길찾기 기준), 실제와 다를 수 있음.
3. 공휴일 정보 출처(한국천문연구원), 지정·변경 반영이 늦을 수 있음.
4. AI·외부 서비스 이용 한도에 따라 기능이 일시적으로 제한될 수 있음.
5. 이용자가 입력한 후보 여행지 이름이 (개인정보 제외 후) AI 입력에 쓰일 수 있음.

---

## 개발자가 할 일 (단계별)

**묶음 A·B 전**
1. Supabase 대시보드 > Project Settings에서 **프로젝트 지역** 확인 → Vercel > Project > Settings > Functions > Region을 같은 곳으로(서울이면 `icn1`). 이것만은 코드 없이 바로 효과.
2. 묶음 A SQL 실행 → 확인 select 결과 알려 주기.

**묶음 C**
3. 공공데이터포털(data.go.kr) 로그인 → "한국천문연구원_특일 정보" 활용신청(개발계정) → 승인 후 마이페이지에서 **일반 인증키(Decoding)** 복사, 개발계정 일일 트래픽·기능 이름(getRestDeInfo)·JSON 지원 여부 확인해서 알려 주기.
4. `.env.local`과 Vercel(Production·Preview)에 `KASI_SERVICE_KEY` 등록.

**묶음 D**
5. 카카오 디벨로퍼스(developers.kakao.com) → 여가 앱(카카오 로그인에 쓰는 앱; **카카오맵 무료 쿼터는 계정의 첫 번째 활성화 앱에만** 적용되니 어느 앱이 첫 앱인지 확인) → 앱 키의 **REST API 키** 확인 → [제품 설정 > 카카오맵] 사용 설정(ON). 대중교통 경로 조회가 별도 신청인지 확인.
6. 카카오모빌리티 디벨로퍼스(developers.kakaomobility.com) 로그인 → 같은 카카오 앱 REST 키로 길찾기 API 사용 가능한지 확인(필요하면 앱 등록·약관 동의).
7. `.env.local`·Vercel에 `KAKAO_REST_API_KEY` 등록. 플랫폼에 서버 IP 제한이 있으면 끄거나 Vercel용 설정.
8. 묶음 D SQL 실행 → 확인 select.

**묶음 E**
9. 묶음 E SQL 실행 → "기준 없이 분포 보기" select 결과로 5건·3명 기준이 적당한지 판단.

**묶음 F**
10. Google AI Studio(aistudio.google.com) → Get API key → 새 프로젝트로 키 생성(결제 연결하지 않음 = 무료 등급).
11. `https://aistudio.google.com/rate-limit`에서 쓸 모델의 RPM·RPD 확인 → 알려 주기.
12. `.env.local`·Vercel에 `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_DAILY_LIMIT` 등록.
13. (묶음 D 전) Supabase > Project Settings > API Keys에서 **secret 키** 발급 → `.env.local`·Vercel에 `SUPABASE_SECRET_KEY`로 등록(`NEXT_PUBLIC_` 붙이지 않기). 묶음 F SQL 실행 전 Integrations > Cron에서 pg_cron 켜기(SQL의 `create extension`으로도 됨).
14. 묶음 F SQL 실행 → 확인 select.
15. 처리방침·약관 개정안(아래 묶음 G) 검토·승인 → D·F 배포 전 게시.

**공통**: 환경변수를 Vercel에 넣은 뒤 재배포해야 반영됨. 키는 채팅·커밋에 붙여 넣지 말고 `.env.local`에 직접.

---

## 구현 순서 (묶음)

- **A. 로딩 큰 원인** — `my_attention()` + 메인 `loading.tsx`·Suspense, `getUser` 1번으로(cache·getClaims), profile·목록 동시 조회, 여행방 첫 데이터 서버에서 받기, `AppShell` 중복 목록 요청 제거. (개발자: Vercel 지역 맞추기)
- **B. 로딩 랜딩** — 점 무늬 SVG → CSS 배경, `s2_map` 압축, 이미지 lazy·WebP, `next/font`, GSAP는 1024px 이상에서만 동적 로드.
- **C. 주말·공휴일 달력** — 공통 달력 날짜 칸 컴포넌트에 요일 색, `/api/holidays` + 연도 캐시, 실패 시 주말만.
- **G. 처리방침·약관 개정** — D·F에 필요한 항목을 먼저 게시(코드상 `/privacy` 문구, 약관 페이지).
- **D. 출발 지역·거리·소요 시간** — `depart_region`, 위치로 찾기(브라우저 안에서만), `places`·`route_cache`, `/api/route`, 자동차 기본·대중교통 버튼.
- **E. 여행지 집계** — `popular_destinations`, `/api/popular`, 조율 현황 한 줄 표시.
- **F. AI 추천** — 테이블·함수, `/api/recommend`, 카드 화면·오류 처리, 규칙 추천은 대체용으로 유지.

각 묶음 끝에 lint·build 1번, TASKS.md 한 줄, 커밋(푸시는 '올려'라고 할 때만).
