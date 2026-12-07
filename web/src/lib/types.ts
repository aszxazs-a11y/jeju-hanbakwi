// docs/api.md 의 "자료 모양"을 그대로 옮긴 타입입니다. (임시 데이터 sample-spots.json 도 이 모양입니다)

export type Spot = {
  id: number;
  title: string;
  category: string;
  area: string;
  address: string;
  lat: number;
  lng: number;
  image_url: string | null; // 사진이 없으면 null → 대체 그림
  image_credit: string | null; // 사진 저작자·라이선스. 있으면 상세에서 반드시 표시
  image_source_url: string | null; // 사진 원본 설명 쪽 주소
  overview: string;
  one_liner: string;
  theme_tags: string[];
  indoor: boolean;
};

// ---------- 내 주제: 제주 특수선 장면 (docs/api.md 아래쪽) ----------

export type Vessel = {
  id: number;
  slug: string; // haenyeo_support · floating_shelter · debris_drone · wind_ctv
  name: string;
  role: string; // 하는 일 (우리 모형을 보고 우리 말로 쓴 설명 · 트윈쉽스 문장을 옮기지 않음)
  why: string; // 왜 필요한가 (공공데이터 숫자 등)
  assumed_length_m: number | null; // 개념 도면용 가정 치수 (실제 설계 아님)
  assumed_beam_m: number | null;
  image_url: string | null;
  image_credit: string | null;
  source_url: string | null;
  model_url: string | null;
};

export type Scene = {
  id: number;
  vessel_id: number;
  vessel_slug?: string; // 샘플 JSON 에만 있음 (서버 응답에는 없음)
  title: string;
  port_name: string;
  address: string;
  area: string;
  lat: number; // 포구에서 바다 쪽으로 띄운 가상 위치
  lng: number;
  port_lat: number | null;
  port_lng: number | null;
  one_liner: string;
  image_url: string | null;
  image_credit: string | null;
  image_source_url: string | null;
  data_source: string;
};

// ---------- 관리자 모드 (12-07, docs/api.md "관리자 주소") ----------

/** 관리자 화면에서 보는 배: 숨김 여부 · 고친 때가 더해짐 */
export type AdminVessel = Vessel & { hidden: boolean; updated_at: string | null };
