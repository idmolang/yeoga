-- 묶음 A: 메인 화면 "지금 챙길 것" 요약 함수 (PLAN_FEEDBACK.md)
-- Supabase SQL Editor 에서 이 파일 전체를 한 번 실행한다. 여러 번 실행해도 된다 (create or replace).
-- 새 함수 1개와 실행 권한만 만든다. 기존 표·데이터는 읽기만 하고 바꾸지 않는다.
--
-- 예전: 메인 화면이 내 여행방마다 12개 표를 모두 읽었다 (방 5개면 요청 60번).
-- 이제: 이 함수 한 번으로 방마다 필요한 것만 받는다 (참여자 이름, 응답한 사람과 가능 날짜, 할 일 개수).
-- 앱은 이 함수가 없으면 예전 방식으로 동작하므로, 실행 전후 모두 화면이 깨지지 않는다.
--
-- 보안: security invoker (부른 사람 권한으로 실행) → trips·members·responses·todos 의 RLS 가 그대로 적용된다.
--       로그인한 사람이 참여한 방만 나오고, 다른 방의 행은 RLS 가 걸러 낸다.

create or replace function public.my_attention()
returns table (
  trip_id uuid,
  members jsonb,     -- 지금 참여 중인 사람 [{user_id, display_name}] (탈퇴 제외, 들어온 순)
  responses jsonb,   -- 응답 [{user_id, available_dates}] (예산·스타일 등 나머지 응답 내용은 보내지 않는다)
  todos_done int,
  todos_total int
)
language sql
stable
security invoker
set search_path = public
as $$
  select
    t.id,
    coalesce((
      select jsonb_agg(jsonb_build_object('user_id', m.user_id, 'display_name', m.display_name) order by m.joined_at)
      from public.members m
      where m.trip_id = t.id and not m.withdrawn
    ), '[]'::jsonb),
    coalesce((
      select jsonb_agg(jsonb_build_object('user_id', r.user_id, 'available_dates', r.available_dates))
      from public.responses r
      where r.trip_id = t.id
    ), '[]'::jsonb),
    (select count(*) from public.todos d where d.trip_id = t.id and d.done)::int,
    (select count(*) from public.todos d where d.trip_id = t.id)::int
  from public.trips t
  where exists (
    select 1 from public.members me
    where me.trip_id = t.id and me.user_id = (select auth.uid()) and not me.withdrawn
  );
$$;

revoke execute on function public.my_attention() from public, anon;
grant execute on function public.my_attention() to authenticated;

-- PostgREST 가 새 함수를 바로 알도록 스키마 정보를 다시 읽게 한다
notify pgrst, 'reload schema';


-- ───────── 실행 후 확인 (아래 select 를 하나씩 실행) ─────────

-- 1) 함수가 있고, security invoker 인지 (prosecdef = false 여야 RLS 를 우회하지 않는다)
select proname, prosecdef as security_definer, provolatile
from pg_proc
where proname = 'my_attention' and pronamespace = 'public'::regnamespace;

-- 2) 실행 권한: authenticated 는 true, anon 은 false 여야 한다
select
  has_function_privilege('authenticated', 'public.my_attention()', 'execute') as authenticated_can_run,
  has_function_privilege('anon', 'public.my_attention()', 'execute') as anon_can_run;

-- 3) SQL Editor 는 로그인 사용자가 아니므로 (auth.uid() 가 비어 있음) 0행이 정상이다
select count(*) as rows_without_login from public.my_attention();

-- 4) (선택) 특정 사용자로 실행해 보기: 아래 '사용자-UUID' 를 Authentication > Users 의 내 User UID 로 바꿔 실행.
--    내가 참여한 방 수만큼 행이 나오면 정상. 마지막 rollback 으로 아무것도 남기지 않는다.
-- begin;
-- select set_config('request.jwt.claims', json_build_object('sub', '사용자-UUID', 'role', 'authenticated')::text, true);
-- set local role authenticated;
-- select trip_id, jsonb_array_length(members) as members, jsonb_array_length(responses) as responses, todos_done, todos_total
-- from public.my_attention();
-- rollback;
