# 어드민 페이지 계획 (2026-12-05, Claude Code 작성 · 승인 대기)

> 계획만 담았다. 코드·DB는 바꾸지 않았다. 승인 후 아래 "구현 순서"의 묶음 단위로 진행한다.
> 관련: `PLAN_FEEDBACK.md`(공용 데이터는 `SUPABASE_SECRET_KEY`로 서버만 쓴다는 결정, 묶음 C~F의 API).

---

## 0. 원칙

1. **어드민 = 기존 로그인 사용자 중 `ADMIN_USER_IDS`에 있는 사람.** 별도 계정·비밀번호 없음. `ADMIN_USER_IDS`는 서버 전용 환경변수(쉼표로 구분한 UUID, `NEXT_PUBLIC_` 없음).
2. **확인은 서버가 매번.** `/admin` 아래 모든 페이지·`/api/admin/*` 라우트·서버 함수가 각자 처음에 `requireAdmin()`을 부른다. Next의 layout은 화면 이동 때 다시 실행되지 않으므로 layout에서 한 번 확인하는 것으로는 부족하다 → **page·route마다** 확인.
3. **어드민이 아니면 404.** 로그인 안 함, 일반 사용자, 이용 제한 사용자 모두 같은 404 화면(`notFound()`)·같은 404 응답. "권한 없음" 문구를 쓰지 않아 페이지가 있다는 것도 드러나지 않는다.
4. **비밀 키는 어드민 확인을 통과한 서버 코드에서만.** `src/lib/supabase/admin.ts`(맨 위 `import "server-only"`)의 `adminDb()`가 **먼저 `requireAdmin()`을 부르고** 나서 비밀 키 클라이언트를 돌려준다. 확인 없이 비밀 키 클라이언트를 얻는 길을 만들지 않는다. (`PLAN_FEEDBACK.md` 묶음 D·F의 서버 라우트용 `serviceDb()`는 따로 두고, 그쪽은 참여자 확인 뒤에만 쓴다.)
5. **브라우저로 가는 것**: 어드민 여부(true/false) 하나, 그리고 어드민 화면에 그릴 결과 숫자·목록뿐. UUID 목록·비밀 키·이메일 원문(누르기 전)은 보내지 않는다.
6. **다른 사용자 화면에 영향 없음.** 통계는 DB 함수 + 5분 캐시, 어드민 코드·그래프는 `/admin` 경로에서만 불러온다. 일반 화면의 요청 경로에는 어드민 확인(문자열 비교 1번) 외에 아무것도 추가하지 않는다.

### 어드민 확인 코드 모양 (구현 때)
```ts
// src/lib/admin.ts  (import "server-only")
const ids = () => (process.env.ADMIN_USER_IDS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
export const isAdminUser = (userId: string | undefined) => !!userId && ids().includes(userId);
export const requireAdmin = cache(async () => {
  const user = await getUser();               // 이미 있는 cached getUser (Auth 서버 확인)
  if (!user || !isAdminUser(user.id)) notFound();
  return user;
});
// API 라우트: const admin = await getAdminOrNull(); if (!admin) return new Response("Not Found", { status: 404 });
```
- `ADMIN_USER_IDS`가 비어 있으면 아무도 어드민이 아니다(안전한 기본값).
- 응답 헤더: `Cache-Control: private, no-store`, `X-Robots-Tag: noindex`. 페이지에도 `robots: { index: false }`.

---

## 1. 화면 구성 (PC 1280px, 기존 틀 그대로)

공통: 왼쪽 메뉴바(`Menubar`), 경로 헤더(`SetHeader` 크럼: "어드민 › 대시보드"), 오른쪽 패널(`Panel`), 흰 카드(`whiteCard`), 색 토큰(`--f-*`). 어드민 화면만의 새 디자인은 만들지 않는다.

### 메뉴바
- 맨 아래 "내 정보"·로그아웃 위에 **"어드민"** 메뉴(아이콘 `lock` 또는 `chart`). 어드민에게만.
- 방식: 루트 layout(서버)이 `isAdminUser(user.id)`를 계산해 `AppShell`에 `isAdmin` 불리언만 넘긴다 → `Menubar`가 조건부로 그림. (이미 하는 `getUser()` 결과를 쓰므로 추가 요청 없음)
- 어드민 안에서의 하위 메뉴는 메뉴바가 아니라 화면 위쪽 탭: **대시보드 · 방 · 사용자 · 관리 기록**.

### `/admin` 대시보드 (위에서 아래로)

| 줄 | 왼쪽 본문 (약 760px) | 오른쪽 패널 |
|---|---|---|
| 1 | **오늘 요약 카드 4개** 가로 한 줄: 오늘 만든 방 · 오늘 가입자 · 오늘 확정된 방 · 오늘 응답 수. 각 카드 큰 숫자 + "어제보다 +3"(초록)/"−2"(빨강)/"어제와 같음" | **API 사용량** 요약(아래 3번), 맨 아래 "기준 시각 12:05 · 새로고침" |
| 2 | **서비스 통계 카드**: 전체 가입자(구글 n · 카카오 n), 전체 방, 단계별 방 수 5칸 | |
| 3 | **북극성 지표 카드 3개**: 확정 전환율 · 평균 응답률 · 만들고 확정까지 평균 일수 (각각 계산식 툴팁) | |
| 4 | **선 그래프**: 최근 30일 일별 새 방 · 새 가입자 · 확정 (3선, 범례, 마우스 올리면 그날 숫자) | |
| 5 | **막대 그래프**: 단계별 방 수 (5막대, 숫자 라벨) | |
| 6 | **인기 여행지 원본 분포 표**: 여행지 · 확정 방 수 · 방장 수 · 이번 달/전체 · 숨김 여부 · [숨기기] 버튼. 위에 "집계 기준(5건·방장 3명) 적용 전 원본이에요. 어드민만 볼 수 있어요." | |

**단계 정의 (5개)** — 앱의 3단계(모으기·조율·준비)를 어드민용으로 나눈 것. 승인 때 이름 확인 필요:
- 모으기: `collecting`, 응답 0개
- 조율: `collecting`이고 응답 1개 이상 (마감 전)
- 확정 대기: 확정 전인데 응답 마감됨(`closed` 또는 마감일 지남)
- 준비: `confirmed`, 여행 종료일이 오늘 이후
- 완료: `confirmed`, 여행 종료일이 지남

**북극성 지표 계산**
- 확정 전환율 = 확정된 방 ÷ (만든 지 14일 이상 지난 방). 막 만든 방이 분모를 끌어내리지 않게 14일 이상만. 전체 기간 + 최근 30일 두 값.
- 평균 응답률 = 방마다 (응답 수 ÷ 탈퇴 제외 참여자 수)의 평균. 참여자 2명 이상 방만.
- 확정까지 평균 일수 = `confirmed_at − created_at` 평균(중앙값도 같이). `confirmed_at`이 없는 예전 확정 방은 `updated_at`으로 대신하고 "예전 방은 추정치" 표시.

**그래프 라이브러리**: **새 라이브러리 없이 직접 SVG**로 그리기를 추천. 선 3개 × 30점, 막대 5개라 SVG 컴포넌트 2개(각 100줄 안팎)면 충분하고 추가 용량 0KB, 라이선스 걱정 없음, 기존 색 토큰 그대로.
- 대안(마우스 확대·많은 점이 필요해지면): **uPlot 1.6.32**, MIT, 최소화 51KB / gzip 약 22KB(직접 측정). `/admin` 그래프 컴포넌트 안에서만 `import("uplot")`로 불러와 다른 화면 번들에는 들어가지 않게.
- 그래프마다 같은 숫자를 표로도 볼 수 있게 "표로 보기" 접기(스크린리더·정확한 값 확인용).

### `/admin/trips` 방 목록
- 위: 검색창(방 이름 또는 초대 코드), 필터(단계 5개 다중 선택, 만든 날짜 시작~끝), 정렬(만든 날짜·참여 인원·응답 수).
- 표: 방 이름 · 단계 배지 · 방장 닉네임 · 참여 인원 · 응답 수 · 만든 날짜 · 확정 날짜. 한 페이지 50개, 아래 페이지 넘김.
- 행을 누르면 `/admin/trips/[id]` 상세: 기본 정보(국내/해외, 후보 기간, 마감일, 확정값), 참여자 표(닉네임·참여일·응답 여부·탈퇴 여부), 응답 현황(응답률, 날짜 겹침 요약), 후보 여행지·득표, 할 일·준비물 개수. 오른쪽 패널: **[방 삭제]**, 초대 링크 복사(어드민이 방에 들어가지는 않음).
- 일정·준비물·지출·댓글의 **내용**은 상세에 띄우지 않는다(관리 목적에 필요 없는 열람 최소화). 개수만.

### `/admin/users` 사용자 목록
- 검색(닉네임), 필터(로그인 방식, 이용 제한 여부), 정렬(가입일·마지막 활동·참여 방 수).
- 표: 닉네임 · 이메일(가림: `lo***@naver.com`) · 로그인 방식(구글/카카오) · 가입일 · 참여 방 수(방장 n) · 마지막 활동 · 상태(정상/이용 제한).
- 이메일 옆 [보기]를 누르면 그 한 사람의 전체 이메일을 서버에서 받아 보여 주고, **열람도 관리 기록에 남긴다**(`view_email`). 목록에는 원문이 절대 내려가지 않는다.
- 행을 누르면 `/admin/users/[id]` 상세: 프로필, 참여한 방 목록(방 이름·단계·방장 여부), 이용 제한 이력. 오른쪽 패널: **[이용 제한] / [제한 해제]**.
- "마지막 활동" = `auth.users.last_sign_in_at`과 그 사람의 마지막 응답·참여 시각 중 늦은 것. (화면 열람까지 추적하지는 않는다 → 표 머리에 "로그인·응답 기준")

### `/admin/logs` 관리 기록
- 표: 시각 · 어드민 닉네임 · 동작(방 삭제/이용 제한/제한 해제/여행지 숨김/숨김 해제/이메일 열람) · 대상(종류·이름 스냅숏·id 앞 8자리) · 사유. 동작 필터, 최근 순, 50개씩.

### 관리 동작 공통 흐름
1. 버튼 누름 → 확인 창(앱 안의 모달, 브라우저 `confirm` 아님).
2. 창 내용: 무엇을 하는지, **되돌릴 수 있는지**(아래 표), 영향(예: "참여자 4명의 여행방이 사라져요"), 사유 입력칸(필수, 200자).
3. **대상 이름을 직접 입력**해야 실행 버튼이 켜진다(방 이름 / 닉네임 / 여행지 이름). 앞뒤 공백 무시, 정확히 같아야 함.
4. 실행 → 서버가 어드민 재확인 → 동작 + 관리 기록을 **한 DB 함수 안에서** 함께 처리(둘 중 하나만 되는 일 없음) → 결과 문구.

| 동작 | 되돌리기 | 확인 창 문구 |
|---|---|---|
| 방 삭제 | **불가** (방과 응답·일정·준비물·지출이 모두 지워짐) | "삭제하면 되돌릴 수 없어요." 관리 기록에는 방 이름·참여 인원·만든 날짜만 남는다 |
| 이용 제한 | 가능 (제한 해제) | "로그인은 되지만 새 방 만들기·참여가 막혀요. 이미 참여한 방은 그대로 보여요." |
| 제한 해제 | 가능 (다시 제한) | |
| 인기 여행지 숨김 | 가능 (숨김 해제) | "추천·인기 목록에서 이 이름이 빠져요. 방 데이터는 그대로예요." |
| 이메일 열람 | 해당 없음 (확인 창 없이, 기록만) | |

---

## 2. API 사용량·비용 (대시보드 오른쪽 패널 + 펼친 표)

| API | 오늘 | 이번 달 | 무료 한도 | 사용률 | 기준 |
|---|---|---|---|---|---|
| Gemini (AI 추천) | n | n | 일 `GEMINI_DAILY_LIMIT` (AI Studio에서 확인한 값) | 오늘 ÷ 일 한도 | 태평양 시간 자정 초기화 |
| 카카오 키워드 장소 검색 | n | n | 일 100,000 | 오늘 ÷ 100,000 | 카카오맵 무료 쿼터는 첫 활성화 앱에만 |
| 카카오모빌리티 자동차 길찾기 | n | n | 일 10,000 | | |
| 카카오 대중교통 경로 | n | n | 일 1,000 | | |
| 공휴일(한국천문연구원) | n | n | 개발계정 일 트래픽(신청 후 확인) | | |

- 숫자 출처: 새 표 `api_usage_daily`. 각 서버 라우트가 외부 API를 **실제로 부를 때만**(캐시 적중 제외) 1 증가, 실패면 `errors`도 1 증가.
- 사용률 80% 이상 주황, 100% 이상 빨강.
- **"아직 연결 안 됨"**: 해당 API의 환경변수가 없고 기록도 0이면 숫자 대신 회색 문구. 지금은 다섯 개 모두 "아직 연결 안 됨"(묶음 C·D·F를 아직 구현하지 않음).
- 비용 칸은 두지 않는다(전부 무료 한도 안에서만 쓰는 설계). 한도 초과 시 유료로 넘어가지 않고 각 기능이 실패 화면으로 간다는 점을 표 아래 한 줄로.
- **Supabase·Vercel 무료 플랜 사용량**: 자동 연동은 하지 않는다(별도 관리 토큰이 필요하고 권한이 넓음). 카드에 링크와 보는 법만:
  - Supabase: 대시보드 → 조직 선택 → **Usage** (DB 용량, 월간 활성 사용자, Egress, Realtime 연결). 무료 플랜은 일정 기간 활동이 없으면 일시정지됨.
  - Vercel: 대시보드 → 팀 → **Usage** (Function 호출·실행 시간, Fast Data Transfer, Image Optimization).
  - 메뉴 이름은 바뀔 수 있으니 구현 때 링크를 다시 확인.

### 수익 (지금은 만들지 않음, 자리만)
- 나중에 결제·광고를 붙이면 대시보드 2줄과 3줄 사이에 "수익" 카드 줄을 넣는다: 오늘·이번 달 매출, 결제 건수, 환불, 광고 노출·수익.
- 데이터는 결제사 웹훅을 받아 `payments` 표에 쌓고, 통계 함수에 합계를 추가하는 방식. 지금은 표·칸·환경변수 모두 만들지 않는다.

---

## 3. 이용 제한을 실제로 막는 위치

| 위치 | 방법 |
|---|---|
| DB (진짜 차단) | `trips`·`members`에 **INSERT 전 트리거**: 지금 로그인한 사람(`auth.uid()`)이 `user_restrictions`에 있으면 오류 "이용이 제한된 계정이에요. 문의: …". `create_trip`·`join_trip`은 security definer지만 안에서 `auth.uid()`는 부른 사람이라 트리거가 그대로 막는다. 앱을 거치지 않고 API를 직접 불러도 막힘. 비밀 키(어드민·서버)로 하는 작업은 `auth.uid()`가 비어 있어 영향 없음 |
| `/new` 화면 | 서버에서 내 제한 여부 확인 → 폼 대신 안내 카드("이용이 제한된 계정이라 새 여행을 만들 수 없어요") |
| 초대 링크 참여(`JoinCard`) | 같은 안내, 참여 버튼 숨김 |
| 메뉴바 "새 여행" 버튼 | 숨기지 않고, 누르면 `/new`의 안내 카드로(별도 요청 추가 없이) |
| 그 밖 | 이미 참여한 방의 응답·일정 등은 막지 않는다(요구 범위: 만들기·참여만). 필요하면 나중에 같은 트리거를 `responses` 등에 추가 |

오류 코드는 `P0001`(기본)로 둬서 앱의 `errorMessage()`가 한국어 문구를 그대로 보여 주게 한다(`42501`이면 "권한이 없어요"로 바뀜).

---

## 4. DB 변경 SQL 초안

> 원칙: 새 표·새 열·새 함수·트리거·인덱스·권한만. 기존 행을 지우거나 바꾸는 문장(`delete`/`update`/`truncate`/`drop table`/열 타입 변경) 없음.
> 새 열은 **기본값 없이 추가한 뒤 기본값을 거는** 방식이라 기존 행은 비어 있는(null) 상태 그대로다(예전 응답이 "오늘"로 잡히지 않게).
> 통계·목록 함수는 `security definer` + `search_path = ''` + **`service_role`에만 실행 권한**. 즉 어드민 확인을 통과한 서버의 비밀 키 클라이언트만 부를 수 있고, 로그인 사용자·비로그인은 부를 수 없다.
> 묶음별 파일로 나눠 `supabase/admin_1.sql` … 로 저장해 SQL Editor에서 실행.

### admin_1 — 관리 기록, 날짜 열, 인덱스

```sql
-- 관리 기록 (서버만 쓰고 읽음: RLS 켜고 정책 없음)
create table if not exists public.admin_actions (
  id bigint generated always as identity primary key,
  admin_id uuid not null,                       -- 어드민 사용자 id (auth.users FK 없음: 어드민이 탈퇴해도 기록 유지)
  action text not null check (action in
    ('delete_trip', 'restrict_user', 'unrestrict_user', 'hide_place', 'unhide_place', 'view_email')),
  target_type text not null check (target_type in ('trip', 'user', 'place')),
  target_id text not null,                      -- 방·사용자 uuid 또는 여행지 이름
  target_label text,                            -- 실행 시점의 방 이름·닉네임 스냅숏
  reason text check (char_length(reason) <= 200),
  detail jsonb not null default '{}',           -- 예: 삭제한 방의 참여 인원·만든 날짜
  created_at timestamptz not null default now()
);
create index if not exists admin_actions_time on public.admin_actions (created_at desc);
alter table public.admin_actions enable row level security;

-- 확정 시각: 앞으로 확정되는 방부터 기록 (예전 방은 null 그대로)
alter table public.trips add column if not exists confirmed_at timestamptz;
create or replace function public.set_confirmed_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.status = 'confirmed' and old.status is distinct from 'confirmed' and new.confirmed_at is null then
    new.confirmed_at := now();
  end if;
  return new;
end $$;
drop trigger if exists trips_confirmed_at on public.trips;   -- 새로 만드는 트리거의 재실행용
create trigger trips_confirmed_at before update of status on public.trips
  for each row execute function public.set_confirmed_at();

-- 응답 처음 작성 시각: 기본값 없이 추가 → 기존 응답은 null, 이후 새 응답부터 기록
alter table public.responses add column if not exists created_at timestamptz;
alter table public.responses alter column created_at set default now();

-- 통계용 인덱스
create index if not exists trips_created_at on public.trips (created_at);
create index if not exists trips_confirmed_at_idx on public.trips (confirmed_at) where confirmed_at is not null;
create index if not exists profiles_created_at on public.profiles (created_at);
create index if not exists responses_created_at on public.responses (created_at) where created_at is not null;
```
확인:
```sql
select tablename, rowsecurity from pg_tables where schemaname = 'public' and tablename = 'admin_actions';
select count(*) as policies from pg_policies where tablename = 'admin_actions';            -- 0
select column_name, column_default from information_schema.columns
  where table_schema = 'public' and ((table_name = 'trips' and column_name = 'confirmed_at')
     or (table_name = 'responses' and column_name = 'created_at'));
select count(*) filter (where created_at is null) as old_null, count(*) as total from public.responses; -- old_null = total (처음엔)
select tgname from pg_trigger where tgname = 'trips_confirmed_at';
select indexname from pg_indexes where indexname in ('trips_created_at', 'trips_confirmed_at_idx', 'profiles_created_at', 'responses_created_at');
```

### admin_2 — 통계 함수

```sql
-- 단계 계산 (어드민 5단계). 한국 날짜 기준
create or replace function public.admin_stage(p_status text, p_deadline date, p_end date, p_responses int)
returns text language sql stable set search_path = '' as $$
  select case
    when p_status = 'confirmed' and p_end is not null and p_end < (now() at time zone 'Asia/Seoul')::date then 'done'
    when p_status = 'confirmed' then 'prepare'
    when p_status = 'closed' or p_deadline < (now() at time zone 'Asia/Seoul')::date then 'waiting'
    when p_responses > 0 then 'coordinate'
    else 'gather'
  end
$$;

-- 대시보드 한 번에: 오늘·어제 요약, 전체, 단계별, 북극성 지표 (jsonb 하나)
create or replace function public.admin_overview()
returns jsonb language sql stable security definer set search_path = '' set statement_timeout = '5s' as $$
  with d as (select (now() at time zone 'Asia/Seoul')::date as today),
  t as (
    select tr.*, (select count(*) from public.responses r where r.trip_id = tr.id)::int as resp,
           (select count(*) from public.members m where m.trip_id = tr.id and not m.withdrawn)::int as mem
    from public.trips tr
  ),
  day_counts as (
    select k.day,
      (select count(*) from public.trips x where (x.created_at at time zone 'Asia/Seoul')::date = k.day) as trips,
      (select count(*) from public.profiles x where (x.created_at at time zone 'Asia/Seoul')::date = k.day) as users,
      (select count(*) from public.trips x where (x.confirmed_at at time zone 'Asia/Seoul')::date = k.day) as confirmed,
      (select count(*) from public.responses x where (x.created_at at time zone 'Asia/Seoul')::date = k.day) as responses
    from d, lateral (values (d.today), (d.today - 1)) k(day)
  )
  select jsonb_build_object(
    'today',     (select to_jsonb(c) from day_counts c, d where c.day = d.today),
    'yesterday', (select to_jsonb(c) from day_counts c, d where c.day = d.today - 1),
    'users_by_provider', (
      select coalesce(jsonb_object_agg(provider, n), '{}') from (
        select coalesce(u.raw_app_meta_data->>'provider', 'unknown') as provider, count(*) as n
        from public.profiles p join auth.users u on u.id = p.user_id group by 1) s),
    'trips_total', (select count(*) from t),
    'stages', (
      select coalesce(jsonb_object_agg(stage, n), '{}') from (
        select public.admin_stage(status, response_deadline, end_date, resp) as stage, count(*) as n from t group by 1) s),
    'conversion_all', (
      select round(avg((status = 'confirmed')::int)::numeric, 3) from t, d where (created_at at time zone 'Asia/Seoul')::date <= d.today - 14),
    'conversion_30d', (
      select round(avg((status = 'confirmed')::int)::numeric, 3) from t, d
      where (created_at at time zone 'Asia/Seoul')::date between d.today - 44 and d.today - 14),
    'response_rate', (select round(avg(least(resp::numeric / mem, 1)), 3) from t where mem >= 2),
    'days_to_confirm_avg', (
      select round(avg(extract(epoch from coalesce(confirmed_at, updated_at) - created_at) / 86400)::numeric, 1)
      from t where status = 'confirmed'),
    'days_to_confirm_median', (
      select percentile_cont(0.5) within group (order by extract(epoch from coalesce(confirmed_at, updated_at) - created_at) / 86400)
      from t where status = 'confirmed'),
    'confirmed_without_time', (select count(*) from t where status = 'confirmed' and confirmed_at is null),
    'generated_at', now()
  );
$$;

-- 최근 N일 일별 새 방·새 가입자·확정 (선 그래프)
create or replace function public.admin_daily(p_days int default 30)
returns table (day date, trips int, users int, confirmed int)
language sql stable security definer set search_path = '' set statement_timeout = '5s' as $$
  with days as (
    select generate_series((now() at time zone 'Asia/Seoul')::date - (least(p_days, 90) - 1),
                           (now() at time zone 'Asia/Seoul')::date, interval '1 day')::date as day)
  select days.day,
    (select count(*) from public.trips x where (x.created_at at time zone 'Asia/Seoul')::date = days.day)::int,
    (select count(*) from public.profiles x where (x.created_at at time zone 'Asia/Seoul')::date = days.day)::int,
    (select count(*) from public.trips x where (x.confirmed_at at time zone 'Asia/Seoul')::date = days.day)::int
  from days order by days.day;
$$;

-- 인기 여행지 원본 분포 (집계 기준 적용 전)
create or replace function public.admin_places_raw()
returns table (name text, trips_all int, trips_this_month int, hosts int, hidden boolean)
language sql stable security definer set search_path = '' as $$
  select trim(t.destination), count(*)::int,
    count(*) filter (where date_trunc('month', t.start_date) = date_trunc('month', now() at time zone 'Asia/Seoul'))::int,
    count(distinct t.host_id)::int,
    exists (select 1 from public.popular_hidden h where h.name = trim(t.destination))
  from public.trips t
  where t.status = 'confirmed' and t.destination is not null
  group by trim(t.destination) order by 2 desc limit 200;
$$;

revoke execute on function public.admin_overview() from public, anon, authenticated;
revoke execute on function public.admin_daily(int) from public, anon, authenticated;
revoke execute on function public.admin_places_raw() from public, anon, authenticated;
grant execute on function public.admin_overview() to service_role;
grant execute on function public.admin_daily(int) to service_role;
grant execute on function public.admin_places_raw() to service_role;
```
(`admin_places_raw`는 admin_4의 `popular_hidden` 표가 필요하므로 admin_4 뒤에 실행하거나, 숨김 열을 빼고 먼저 만든다. 구현 때 파일 순서로 정리.)

확인:
```sql
select p.proname, p.prosecdef,
  has_function_privilege('authenticated', p.oid, 'execute') as authenticated_can_run,  -- false
  has_function_privilege('anon', p.oid, 'execute') as anon_can_run,                    -- false
  has_function_privilege('service_role', p.oid, 'execute') as service_role_can_run     -- true
from pg_proc p where p.pronamespace = 'public'::regnamespace
  and p.proname in ('admin_overview', 'admin_daily', 'admin_places_raw');
select public.admin_overview();          -- SQL Editor(관리자 권한)에서는 실행됨
select * from public.admin_daily(30);
```

### admin_3 — 방·사용자 목록 (서버 검색·페이지 넘김)

```sql
create or replace function public.admin_trips(
  p_q text default null, p_stages text[] default null, p_from date default null, p_to date default null,
  p_limit int default 50, p_offset int default 0)
returns table (id uuid, name text, invite_code text, stage text, host_name text,
               members int, responses int, created_at timestamptz, confirmed_at timestamptz, total bigint)
language sql stable security definer set search_path = '' set statement_timeout = '5s' as $$
  with base as (
    select t.*, (select count(*) from public.responses r where r.trip_id = t.id)::int as resp,
           (select count(*) from public.members m where m.trip_id = t.id and not m.withdrawn)::int as mem,
           (select m.display_name from public.members m where m.trip_id = t.id and m.user_id = t.host_id) as host_name
    from public.trips t
    where (p_q is null or t.name ilike '%' || p_q || '%' or t.invite_code = p_q)
      and (p_from is null or (t.created_at at time zone 'Asia/Seoul')::date >= p_from)
      and (p_to is null or (t.created_at at time zone 'Asia/Seoul')::date <= p_to)
  ), staged as (
    select b.*, public.admin_stage(b.status, b.response_deadline, b.end_date, b.resp) as stage from base b
  )
  select id, name, invite_code, stage, host_name, mem, resp, created_at, confirmed_at, count(*) over ()
  from staged where p_stages is null or stage = any (p_stages)
  order by created_at desc limit least(p_limit, 100) offset greatest(p_offset, 0);
$$;

-- 사용자 목록: 이메일은 가린 값만 (원문은 admin_user_email 로 한 명씩)
create or replace function public.admin_users(
  p_q text default null, p_provider text default null, p_restricted boolean default null,
  p_limit int default 50, p_offset int default 0)
returns table (user_id uuid, name text, email_masked text, provider text, joined_at timestamptz,
               trips int, hosted int, last_active timestamptz, restricted boolean, total bigint)
language sql stable security definer set search_path = '' set statement_timeout = '5s' as $$
  select p.user_id, p.name,
    case when u.email is null or position('@' in u.email) = 0 then null
         else left(split_part(u.email, '@', 1), 2) || '***@' || split_part(u.email, '@', 2) end,
    coalesce(u.raw_app_meta_data->>'provider', 'unknown'),
    p.created_at,
    (select count(*) from public.members m where m.user_id = p.user_id and not m.withdrawn)::int,
    (select count(*) from public.trips t where t.host_id = p.user_id)::int,
    greatest(u.last_sign_in_at, (select max(r.updated_at) from public.responses r where r.user_id = p.user_id)),
    exists (select 1 from public.user_restrictions x where x.user_id = p.user_id),
    count(*) over ()
  from public.profiles p join auth.users u on u.id = p.user_id
  where (p_q is null or p.name ilike '%' || p_q || '%')
    and (p_provider is null or u.raw_app_meta_data->>'provider' = p_provider)
    and (p_restricted is null or exists (select 1 from public.user_restrictions x where x.user_id = p.user_id) = p_restricted)
  order by p.created_at desc limit least(p_limit, 100) offset greatest(p_offset, 0);
$$;

-- 이메일 원문 한 명: 열람 기록을 같은 함수 안에서 남긴다
create or replace function public.admin_user_email(p_admin uuid, p_user uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare v_email text; v_name text;
begin
  select u.email, p.name into v_email, v_name from auth.users u left join public.profiles p on p.user_id = u.id where u.id = p_user;
  insert into public.admin_actions (admin_id, action, target_type, target_id, target_label)
    values (p_admin, 'view_email', 'user', p_user::text, v_name);
  return v_email;
end $$;

revoke execute on function public.admin_trips(text, text[], date, date, int, int) from public, anon, authenticated;
revoke execute on function public.admin_users(text, text, boolean, int, int) from public, anon, authenticated;
revoke execute on function public.admin_user_email(uuid, uuid) from public, anon, authenticated;
grant execute on function public.admin_trips(text, text[], date, date, int, int) to service_role;
grant execute on function public.admin_users(text, text, boolean, int, int) to service_role;
grant execute on function public.admin_user_email(uuid, uuid) to service_role;
```
- 방·사용자 상세는 비밀 키 클라이언트로 일반 `select`(RLS 무시)를 써서 필요한 열만 읽는다(새 함수 불필요).
- `p_q`의 `%`·`_`는 서버에서 이스케이프하고 길이 30자 제한.
- `p_admin`은 브라우저가 보내지 않고 서버가 `requireAdmin()` 결과의 id를 넣는다.

확인:
```sql
select * from public.admin_trips(null, null, null, null, 5, 0);
select user_id, name, email_masked, provider, trips, restricted from public.admin_users(null, null, null, 5, 0);
select p.proname, has_function_privilege('authenticated', p.oid, 'execute') as authenticated_can_run
from pg_proc p where p.proname in ('admin_trips', 'admin_users', 'admin_user_email');  -- 모두 false
```

### admin_4 — 이용 제한, 여행지 숨김, 관리 동작 함수

```sql
create table if not exists public.user_restrictions (
  user_id uuid primary key references auth.users (id) on delete cascade,
  reason text check (char_length(reason) <= 200),
  restricted_by uuid not null,
  restricted_at timestamptz not null default now()
);
alter table public.user_restrictions enable row level security;
drop policy if exists "restrictions: 내 상태 읽기" on public.user_restrictions;   -- 새 표의 정책 재실행용
create policy "restrictions: 내 상태 읽기" on public.user_restrictions
  for select to authenticated using (user_id = (select auth.uid()));   -- 화면 안내용. 다른 사람 것은 안 보임

create table if not exists public.popular_hidden (
  name text primary key check (char_length(name) between 1 and 30),
  hidden_by uuid not null,
  hidden_at timestamptz not null default now()
);
alter table public.popular_hidden enable row level security;   -- 정책 없음: 서버·집계 함수만

-- 방 만들기·참여 차단 트리거
create or replace function public.block_restricted() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is not null
     and exists (select 1 from public.user_restrictions r where r.user_id = (select auth.uid())) then
    raise exception '이용이 제한된 계정이에요. 새 여행을 만들거나 참여할 수 없어요.';
  end if;
  return new;
end $$;
drop trigger if exists trips_block_restricted on public.trips;
create trigger trips_block_restricted before insert on public.trips
  for each row execute function public.block_restricted();
drop trigger if exists members_block_restricted on public.members;
create trigger members_block_restricted before insert on public.members
  for each row execute function public.block_restricted();

-- 관리 동작: 동작과 기록을 한 번에 (서버가 requireAdmin 후 비밀 키로만 호출)
create or replace function public.admin_restrict(p_admin uuid, p_user uuid, p_reason text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_name text;
begin
  select name into v_name from public.profiles where user_id = p_user;
  if v_name is null then raise exception '사용자를 찾을 수 없어요'; end if;
  insert into public.user_restrictions (user_id, reason, restricted_by) values (p_user, p_reason, p_admin)
    on conflict (user_id) do nothing;
  insert into public.admin_actions (admin_id, action, target_type, target_id, target_label, reason)
    values (p_admin, 'restrict_user', 'user', p_user::text, v_name, p_reason);
end $$;

create or replace function public.admin_unrestrict(p_admin uuid, p_user uuid, p_reason text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_name text;
begin
  select name into v_name from public.profiles where user_id = p_user;
  delete from public.user_restrictions where user_id = p_user;    -- 제한 해제 동작 자체 (사용자 데이터 아님)
  insert into public.admin_actions (admin_id, action, target_type, target_id, target_label, reason)
    values (p_admin, 'unrestrict_user', 'user', p_user::text, v_name, p_reason);
end $$;

create or replace function public.admin_delete_trip(p_admin uuid, p_trip uuid, p_confirm_name text, p_reason text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_trip public.trips; v_members int;
begin
  select * into v_trip from public.trips where id = p_trip for update;
  if v_trip.id is null then raise exception '방을 찾을 수 없어요'; end if;
  if trim(p_confirm_name) <> v_trip.name then raise exception '방 이름이 일치하지 않아요'; end if;  -- 서버에서도 다시 확인
  select count(*) into v_members from public.members where trip_id = p_trip and not withdrawn;
  insert into public.admin_actions (admin_id, action, target_type, target_id, target_label, reason, detail)
    values (p_admin, 'delete_trip', 'trip', p_trip::text, v_trip.name, p_reason,
            jsonb_build_object('members', v_members, 'created_at', v_trip.created_at, 'status', v_trip.status));
  delete from public.trips where id = p_trip;   -- 관리 동작 "방 삭제" 자체. 하위 데이터는 FK cascade
end $$;

create or replace function public.admin_hide_place(p_admin uuid, p_name text, p_hide boolean, p_reason text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_hide then
    insert into public.popular_hidden (name, hidden_by) values (trim(p_name), p_admin) on conflict (name) do nothing;
  else
    delete from public.popular_hidden where name = trim(p_name);
  end if;
  insert into public.admin_actions (admin_id, action, target_type, target_id, target_label, reason)
    values (p_admin, case when p_hide then 'hide_place' else 'unhide_place' end, 'place', trim(p_name), trim(p_name), p_reason);
end $$;

revoke execute on function public.admin_restrict(uuid, uuid, text) from public, anon, authenticated;
revoke execute on function public.admin_unrestrict(uuid, uuid, text) from public, anon, authenticated;
revoke execute on function public.admin_delete_trip(uuid, uuid, text, text) from public, anon, authenticated;
revoke execute on function public.admin_hide_place(uuid, text, boolean, text) from public, anon, authenticated;
grant execute on function public.admin_restrict(uuid, uuid, text) to service_role;
grant execute on function public.admin_unrestrict(uuid, uuid, text) to service_role;
grant execute on function public.admin_delete_trip(uuid, uuid, text, text) to service_role;
grant execute on function public.admin_hide_place(uuid, text, boolean, text) to service_role;
```
- 함수 안의 `delete` 3개는 **어드민이 버튼을 눌러 실행하는 관리 동작**이다. SQL 파일을 실행하는 것만으로는 아무 행도 지워지지 않는다.
- `PLAN_FEEDBACK.md` 묶음 E의 `popular_destinations()`에 `and not exists (select 1 from public.popular_hidden h where h.name = trim(t.destination))` 조건을 추가한다(E 구현 때).

확인:
```sql
select tablename, rowsecurity from pg_tables where schemaname = 'public' and tablename in ('user_restrictions', 'popular_hidden');
select tablename, policyname, cmd from pg_policies where tablename in ('user_restrictions', 'popular_hidden');
select tgname, tgrelid::regclass from pg_trigger where tgname in ('trips_block_restricted', 'members_block_restricted');
select p.proname, has_function_privilege('authenticated', p.oid, 'execute') as authenticated_can_run,
       has_function_privilege('service_role', p.oid, 'execute') as service_role_can_run
from pg_proc p where p.proname in ('admin_restrict', 'admin_unrestrict', 'admin_delete_trip', 'admin_hide_place');
select count(*) from public.user_restrictions;   -- 0
```

### admin_5 — 외부 API 호출 기록

```sql
create table if not exists public.api_usage_daily (
  api text not null check (api in ('gemini', 'kakao_keyword', 'kakao_car', 'kakao_transit', 'kasi_holiday')),
  day date not null,              -- Gemini 는 태평양 시간 날짜, 나머지는 한국 날짜 (서버가 계산해 넣는다)
  calls int not null default 0,
  errors int not null default 0,
  primary key (api, day)
);
alter table public.api_usage_daily enable row level security;   -- 정책 없음

create or replace function public.log_api_call(p_api text, p_day date, p_ok boolean)
returns void language sql security definer set search_path = '' as $$
  insert into public.api_usage_daily (api, day, calls, errors) values (p_api, p_day, 1, case when p_ok then 0 else 1 end)
  on conflict (api, day) do update set calls = public.api_usage_daily.calls + 1,
    errors = public.api_usage_daily.errors + case when p_ok then 0 else 1 end;
$$;
revoke execute on function public.log_api_call(text, date, boolean) from public, anon, authenticated;
grant execute on function public.log_api_call(text, date, boolean) to service_role;
```
- 기록은 외부 API 응답을 기다린 **뒤에** 비동기로(`after()` 사용) 남겨 사용자 응답 시간을 늘리지 않는다.
- 사용자·방 정보는 남기지 않는다(날짜별 횟수만).

확인:
```sql
select tablename, rowsecurity from pg_tables where tablename = 'api_usage_daily';
select has_function_privilege('authenticated', 'public.log_api_call(text, date, boolean)', 'execute');  -- false
select * from public.api_usage_daily order by day desc limit 10;   -- 처음엔 0행
```

### (선택) 관리 기록 보관 기간
- 관리 기록은 **1년 보관** 제안. 자동 삭제를 원하면 `PLAN_FEEDBACK.md`의 `ai_calls`와 같은 pg_cron 예약 작업(`admin-actions-1y`, 매일 `created_at < now() - interval '1 year'` 삭제)을 둔다. 원치 않으면 처리방침에 "서비스 종료 시까지 보관"으로 적는다. 승인 때 결정.

---

## 5. 새 API 라우트와 어드민 확인

모든 라우트 공통: ① 로그인·어드민 확인(`getAdminOrNull()`; 아니면 **404**, 본문 `Not Found`) ② 입력 검증(zod 없이 직접, 길이·형식) ③ `adminDb()`(비밀 키)로 DB 함수 호출 ④ `Cache-Control: private, no-store`. 상태를 바꾸는 POST는 `Origin` 헤더가 우리 도메인인지도 확인(다른 사이트에서 몰래 보내는 요청 차단).

| 라우트 | 메서드 | 입력 | 출력 | 비고 |
|---|---|---|---|---|
| `/api/admin/overview` | GET | – | `admin_overview()` jsonb + `daily[]` + `apiUsage[]` | 5분 캐시. `?fresh=1`이면 캐시 무시(새로고침 버튼) |
| `/api/admin/places` | GET | – | `admin_places_raw()` 행 | 5분 캐시 |
| `/api/admin/trips` | GET | `q, stages, from, to, page` | `{ rows, total }` | 캐시 없음 |
| `/api/admin/trips/[id]` | GET | – | 방 상세(참여자·응답 현황·개수) | |
| `/api/admin/trips/[id]/delete` | POST | `{ confirmName, reason }` | `{ ok }` / `{ error }` | `admin_delete_trip` |
| `/api/admin/users` | GET | `q, provider, restricted, page` | `{ rows, total }` (이메일 가림) | |
| `/api/admin/users/[id]` | GET | – | 사용자 상세 | |
| `/api/admin/users/[id]/email` | POST | – | `{ email }` | 열람 기록 남김. GET이 아닌 POST(주소창·기록에 남지 않게) |
| `/api/admin/users/[id]/restrict` | POST | `{ confirmName, reason, restrict: boolean }` | `{ ok }` | 닉네임 일치를 서버에서도 확인 |
| `/api/admin/places/hide` | POST | `{ name, confirmName, reason, hide: boolean }` | `{ ok }` | |
| `/api/admin/logs` | GET | `action, page` | `{ rows, total }` | |

- 화면(서버 컴포넌트)은 처음 그릴 때 위 라우트를 거치지 않고 같은 서버 함수(`src/lib/admin/queries.ts`)를 직접 부른다. 라우트는 검색·필터·페이지 넘김·관리 동작 때 브라우저가 부른다. 두 경로 모두 `requireAdmin()`이 맨 앞.
- 캐시: 통계는 Next `"use cache"` + `cacheLife` 5분(구현 전 `node_modules/next/dist/docs/`의 캐시 문서 확인). 캐시 항목은 어드민 확인을 통과한 코드 안에서만 읽히고, 사용자별 데이터가 아니라 전체 통계라 섞일 위험이 없다. CDN 캐시는 쓰지 않는다(`private`).
- 다른 사용자 영향: 통계 함수에 `statement_timeout 5s`, 필요한 인덱스 추가. 어드민 페이지는 동적 렌더링이고 일반 화면과 코드·캐시를 공유하지 않는다.

---

## 6. 개인정보 처리방침·이용약관에 추가할 내용

개인정보 처리방침(`/privacy`, `PrivacyPanel`)
1. **운영자 열람**: 운영자는 문의 대응, 부정 이용 방지·이용 제한, 서비스 운영 통계 목적으로 회원 정보(닉네임, 가입일, 로그인 방식, 참여 여행방 목록, 마지막 로그인·응답 시각)와 여행방 정보(이름, 참여자, 응답 현황)를 열람할 수 있다. 일정·준비물·지출·댓글 내용은 관리 화면에 표시하지 않는다.
2. **이메일 문구 수정**: 지금 문구 "여행방에는 보이지 않고, 다른 곳에 쓰지 않아요"를 "로그인 확인과, 문의·부정 이용 대응이 필요할 때 운영자 확인용으로만 써요. 운영자가 열람하면 그 기록이 남아요."로 바꾼다. (지금 문구 그대로면 어드민의 이메일 열람이 처리방침과 어긋난다)
3. **이용 제한 정보**: 제한 사유·일시·처리자를 제한 해제 시까지 보관, 해제 후에도 관리 기록에 남음.
4. **관리 기록**: 운영자가 한 관리 동작(방 삭제, 이용 제한·해제, 이메일 열람 등)의 일시·대상·사유를 1년(또는 결정한 기간) 보관.
5. **통계**: 가입·방 만들기·확정 등은 개인을 알아볼 수 없는 숫자로 집계해 서비스 개선에 사용.
6. 외부 API 호출 기록: 날짜별 호출 횟수만 저장, 개인 정보 없음.
7. 운영자(개인정보 보호책임자) 이름·연락처, 시행일·변경 이력.

이용약관
1. 이용 제한 사유(예: 타인 비방·스팸·서비스 방해·타인 정보 무단 입력), 제한 내용(새 여행 만들기·참여 불가), 이의 제기 방법(문의 메일).
2. 운영자가 약관 위반 여행방을 사전 통지 없이 삭제할 수 있고, 삭제는 되돌릴 수 없음.

---

## 7. 개발자가 할 일

1. **내 UUID 찾기**: Supabase 대시보드 → Authentication → Users → 내 계정(이메일 또는 가입 시각으로 찾기) 행 → **User UID** 복사.
   - 카카오 계정이라 이메일이 없으면 SQL Editor에서:
     `select u.id, p.name, u.created_at, u.raw_app_meta_data->>'provider' from auth.users u left join public.profiles p on p.user_id = u.id order by u.created_at desc limit 20;` → 내 닉네임 행의 `id`.
   - 구글·카카오 둘 다로 로그인해 봤다면 계정이 2개다. 둘 다 넣으려면 쉼표로.
2. **비밀 키 발급**: Supabase → Project Settings → API Keys → **secret 키** 생성(아직 없으면). 채팅·커밋에 붙이지 말 것.
3. **환경변수 등록**: `.env.local`과 Vercel(Production, Preview 모두)에
   - `ADMIN_USER_IDS=uuid1,uuid2`
   - `SUPABASE_SECRET_KEY=...`
   (`NEXT_PUBLIC_` 붙이지 않기) → Vercel 재배포.
4. SQL을 묶음 순서대로 SQL Editor에서 실행하고 각 확인 select 결과 알려 주기: admin_1 → admin_4 → admin_2 → admin_3 → admin_5.
5. 단계 이름 5개(모으기·조율·확정 대기·준비·완료)와 관리 기록 보관 기간(1년 자동 삭제 / 계속 보관) 결정.
6. 처리방침·약관 개정 문구 승인 → 사용자 목록(이메일)·관리 기능 배포 **전에** 게시.
7. 배포 후 확인: 어드민 계정으로 메뉴 링크·`/admin` 보임, 다른 계정(또는 시크릿 창)으로 `/admin`·`/api/admin/overview`가 404.

---

## 8. 구현 순서 (묶음)

- **H1 기반**: `ADMIN_USER_IDS`·`requireAdmin()`·404 처리, `adminDb()`(server-only, 어드민 확인 후에만), 메뉴바 "어드민" 링크(불리언만 전달), `/admin` 빈 틀과 탭. SQL admin_1.
- **H2 대시보드 통계**: 오늘 요약·서비스 통계·북극성 지표 카드, SVG 선·막대 그래프(라이브러리 없음), 5분 캐시와 새로고침. SQL admin_2(숨김 열 제외판).
- **H3 방·사용자 목록과 상세**: 검색·필터·페이지 넘김, 이메일 가림과 [보기](열람 기록). SQL admin_3. 처리방침 개정 게시가 먼저.
- **H4 관리 기능과 기록**: 이용 제한·해제(DB 트리거 + `/new`·참여 화면 안내), 방 삭제, 인기 여행지 숨김, 이름 입력 확인 창, `/admin/logs`, 인기 여행지 원본 표. SQL admin_4 → admin_2 재실행(숨김 열 포함). 약관 개정 게시가 먼저.
- **H5 API 사용량 카드**: `api_usage_daily`·`log_api_call`, 대시보드 패널(지금은 모두 "아직 연결 안 됨"), Supabase·Vercel 사용량 링크 카드. SQL admin_5. 이후 `PLAN_FEEDBACK.md` 묶음 C·D·F를 구현할 때 각 라우트에 기록 한 줄씩 추가.

각 묶음 끝에 lint·build 1번, TASKS.md 한 줄, 커밋(푸시는 '올려'라고 할 때만). `PLAN_FEEDBACK.md`의 남은 묶음(B~F)과의 순서는 승인 때 정한다(어드민 H1~H2는 다른 묶음과 겹치는 파일이 거의 없어 먼저 해도 된다).
