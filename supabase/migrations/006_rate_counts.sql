-- 006_rate_counts.sql — 사용량 셈을 DB 에(12-07)
-- Supabase 대시보드 > SQL Editor 에 통째로 붙여 넣고 실행합니다. (여러 번 실행해도 안전)
-- 이 표가 없어도 서버는 돌아갑니다(서버 메모리에 세므로 한도가 느슨해질 뿐).

-- 왜: 서버리스(Vercel)는 서버 조각이 여러 개 뜨고 자주 새로 켜집니다. 메모리에만 세면 조각마다 따로 세어
--     챗봇 한도(Gemini 무료 한도 지키기)와 관리자 암호 잠금이 느슨해집니다. 모두가 같은 숫자를 보도록 DB 에 셉니다.
create table if not exists public.rate_counts (
  key        text not null,                          -- 무엇을 · 누가: chat:ip:<IP 지문> · chat:day · admin-fail:<IP 지문>
  bucket     text not null,                          -- 어느 시간 칸: 2026-12-07T10:31 (분) · 2026-12-07 (날) · w2977… (10분)
  count      integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (key, bucket)
);

create index if not exists rate_counts_updated_idx on public.rate_counts (updated_at);

-- 그 칸의 숫자를 1 올리고, 올린 뒤의 값을 돌려줍니다.
-- "읽고 → 더해서 → 쓰기"를 서버에서 따로 하면 두 요청이 겹칠 때 숫자가 새므로, DB 가 한 번에 처리합니다.
create or replace function public.bump_rate(p_key text, p_bucket text)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  n integer;
begin
  -- 지난 칸 청소: 이틀 넘은 줄은 다시 볼 일이 없습니다(IP 지문도 함께 사라짐)
  delete from rate_counts where updated_at < now() - interval '2 days';

  insert into rate_counts as r (key, bucket, count)
  values (p_key, p_bucket, 1)
  on conflict (key, bucket) do update set count = r.count + 1, updated_at = now()
  returning r.count into n;
  return n;
end;
$$;

-- 보안 (001 · 003 · 004 · 005 와 같은 방식): 비밀 키를 가진 서버만 읽고 씁니다.
alter table public.rate_counts enable row level security;
revoke all on public.rate_counts from anon, authenticated;
grant  all on public.rate_counts to service_role;
revoke all on function public.bump_rate(text, text) from public, anon, authenticated;
grant  execute on function public.bump_rate(text, text) to service_role;

notify pgrst, 'reload schema';
