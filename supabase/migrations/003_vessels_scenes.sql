-- 003_vessels_scenes.sql — 내 주제: 제주 특수선 장면 (이한길)
-- Supabase SQL Editor 에서 001 · 002 다음에 실행합니다. (여러 번 실행해도 안전)
-- 관광지(spots) 표는 그대로 두고, 특수선(vessels)과 장면(scenes) 표를 더합니다.

-- 1) 특수선 4종 ----------------------------------------------------------------
create table if not exists public.vessels (
  id                bigint primary key,                 -- 샘플 데이터의 번호를 그대로 씁니다
  slug              text not null unique,               -- haenyeo_support · floating_shelter · debris_drone · wind_ctv
  name              text not null,
  role              text not null default '',           -- 하는 일 (트윈쉽스 홈페이지 문구 요약)
  why               text not null default '',           -- 왜 필요한가 (공공데이터 숫자 등)
  assumed_length_m  numeric,                            -- 개념 도면용 가정 치수 (실제 설계 아님)
  assumed_beam_m    numeric,
  image_url         text,
  image_credit      text,
  source_url        text,
  model_url         text,                               -- 3D 모델(.glb). 아직 없음
  updated_at        timestamptz not null default now()
);

-- 2) 장면 20곳 (어느 배가 어느 마을 앞바다에 있나) ----------------------------------
create table if not exists public.scenes (
  id                bigint primary key,
  vessel_id         bigint not null references public.vessels (id) on delete cascade,
  title             text not null,
  port_name         text not null,                      -- 공공데이터의 어항 이름
  address           text not null default '',
  area              text not null,                      -- 제주시 · 서귀포시 · 동부 · 서부
  lat               double precision not null,          -- 배 위치: 포구에서 바다 쪽으로 띄운 가상 위치
  lng               double precision not null,
  port_lat          double precision,                   -- 포구 위치 (공공데이터 원본)
  port_lng          double precision,
  one_liner         text not null default '',
  image_url         text,
  image_credit      text,
  image_source_url  text,
  data_source       text not null default '',           -- 어느 공공데이터에서 왔는지
  updated_at        timestamptz not null default now()
);

create index if not exists scenes_vessel_idx on public.scenes (vessel_id);

-- 3) 보안 (001 과 같은 방식) ------------------------------------------------------
-- RLS 를 켜고 정책을 만들지 않습니다 => 공개 키(anon)로는 못 읽고, 비밀 키를 가진 서버만 읽습니다.
alter table public.vessels enable row level security;
alter table public.scenes  enable row level security;

revoke all on public.vessels, public.scenes from anon, authenticated;
grant  all on public.vessels, public.scenes to service_role;
