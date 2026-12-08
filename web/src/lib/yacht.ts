// 전기 레저관광선 설계 기본안(/yacht)의 설계 선택 · 역할 · 설계 단계 · 주소 · 근거 · 문의 링크. 화면 없이 테스트합니다(yacht.test.ts).
// - 12-08: 개인 요트 → 제주 전기추진선박 특구(후보 과제)의 실증 선박 '레저관광선'으로 전면 교체.
// - 12-08 현업 재검토: 트윈쉽스는 배를 파는 쪽이 아니라 설계(기본 · 상세설계 · 건조 감리)를 맡는 쪽.
//   그래서 "옵션 고르기"가 아니라 "설계 옵션"으로, 선택마다 설계에서 함께 검토할 것을 붙이고,
//   설계를 크게 바꾸는 순서(충전 → 승하선 → 좌석 → 위층)로 보여 줍니다. 근거: docs/research/yacht-direction.md
// - 가격 · 성능 · 정원(태울 사람 수) 숫자는 적지 않습니다. 정원은 안전검사에서 정해져요. 길이는 모형의 가정 치수입니다.

import { SITE, VIDEO } from "./twinships";

/** 구성안의 배(한 척). slug 는 블렌더 모형 파일 · hulls.json 선형 이름(tools/build_ships_blender.py 의 tour_catamaran) */
export const VESSEL = {
  slug: "tour_catamaran",
  name: "전기 레저관광선",
  kind: "쌍동선 · 2층 관광선",
  lengthM: 18, // 모형의 가정 길이(hulls.json 과 같음)
  summary:
    "두 선체 위에 통유리 객실을 얹고, 위층 앞에 조타실 · 뒤에 전망 갑판을 둔 관광선 유형이에요. 뒤 갑판은 타고 내리며 기다리는 곳이고, 침실 · 선베드 · 수영 발판은 없어요.",
} as const;

// 설계 선택. hint = 고른 칸 아래 한 줄(무엇인지 + 설계에서 함께 볼 것), review = 설계 의뢰 메모에 넣을 검토 항목.
// 숫자(용량 · 길이 · 정원)는 쓰지 않음 — 선사의 운항 조건이 정해져야 계산할 수 있는 값이라 지어내지 않음.

/** 충전 방식: 제주 특구 후보 과제(2025-11 공고)의 실증 두 가지와 같은 이름. 배터리 용량 · 운항 일정 · 전력 계통을 가장 크게 바꿈 */
export const CHARGE_OPTIONS = [
  {
    id: "port",
    name: "항만 충전",
    hint: "부두 충전기 케이블을 뒤 갑판 충전구에 꽂아요(특구 실증 ①). 손님이 타고 내리는 동안 충전이 끝나야 해서, 회항 간격에 맞춰 배터리 용량과 충전 계통을 정해요.",
    review: "회항 간격에 맞춘 배터리 용량 · 육상 충전 계통 연결",
  },
  {
    id: "ship",
    name: "선박 간 충전",
    hint: "충전 전용선이 옆에 붙어 우현 충전구로 채워 줘요(특구 실증 ②). 두 배가 맞닿는 쪽의 방현대 · 계류 장치와 충전구 자리를 함께 설계해요.",
    review: "충전선 계류 · 방현대 · 우현 충전구 자리",
  },
] as const;

/** 승하선(타고 내리기) 방식: 접안할 부두 조건에 따라 정함 */
export const BOARDING_OPTIONS = [
  {
    id: "side",
    name: "옆 승하선문",
    hint: "배 옆을 부두에 대고 양옆 노란 문에 건널판을 걸쳐요. 부두 높이 · 물 높이 차이에 맞춰 문 위치와 건널판을 정해요.",
    review: "부두 높이 · 조석 차에 맞춘 문 위치 · 건널판",
  },
  {
    id: "stern",
    name: "선미 승하선 발판",
    hint: "배 뒤를 부두에 대고 두 선체 뒤를 잇는 발판 · 가운데 계단으로 타요. 선미 접안이라 발판 높이와 추진기 보호를 함께 봐요.",
    review: "선미 발판 높이 · 접안 때 추진기 보호",
  },
] as const;

/** 실내(객실) 좌석 배치. 좌석 수 · 정원은 세지 않음 — 정원은 안전검사에서 정해져 검사증에 적혀요 */
export const SEATING_OPTIONS = [
  {
    id: "theater",
    name: "극장식 줄 좌석",
    hint: "모든 좌석이 앞을 보고 통로가 곧아요(짧은 섬 노선형). 좌석 줄 사이 통로로 비상 탈출 길을 잡고, 정원에 맞춰 구명설비를 둬요.",
    review: "좌석 줄 통로 · 비상 탈출 길 · 구명설비 배치",
  },
  {
    id: "table",
    name: "마주 보는 테이블 좌석",
    hint: "창가 탁자에 마주 앉아요(해설 투어형). 탁자 때문에 통로가 좁아지지 않게 탈출 길을 먼저 확보해요.",
    review: "탁자 사이 탈출 길 확보 · 구명설비 배치",
  },
] as const;

/** 위층 전망 갑판 */
export const UPPER_OPTIONS = [
  {
    id: "covered",
    name: "지붕 있는 전망 갑판",
    hint: "벤치 위를 지붕으로 덮고 윗면에 태양광 판을 얹어요. 높은 곳에 무게가 실려 복원성 검토가 필요해요.",
    review: "지붕 · 태양광 판 무게와 복원성",
  },
  {
    id: "open",
    name: "열린 전망 갑판",
    hint: "지붕 없이 탁 트인 위층이에요. 바람 · 물보라를 그대로 받아 난간 · 미끄럼 방지를 꼼꼼히 봐요.",
    review: "위층 난간 · 미끄럼 방지",
  },
] as const;

type Id<T extends readonly { id: string }[]> = T[number]["id"];

export type YachtChoice = {
  upper: Id<typeof UPPER_OPTIONS>;
  seating: Id<typeof SEATING_OPTIONS>;
  boarding: Id<typeof BOARDING_OPTIONS>;
  charge: Id<typeof CHARGE_OPTIONS>;
};

export const DEFAULT_CHOICE: YachtChoice = { upper: "covered", seating: "theater", boarding: "side", charge: "port" };

/** 블렌더에서 option="..." 을 붙인 부품 묶음 중 보일 것(tools/build_ships_blender.py 의 tour_catamaran 과 이름이 같음) */
export function visibleOptions(c: YachtChoice): Set<string> {
  const on = new Set<string>([`board_${c.boarding}`, `charge_${c.charge}`]);
  if (c.upper === "covered") on.add("upper_roof");
  return on;
}

/** 이 항목을 바꾸면 실내를 보여 줘야 하는지 → 화면이 실내 배치 보기로 바뀜(나머지는 겉에서 보임) */
export const isInteriorChange = (next: Partial<YachtChoice>) => "seating" in next;

const ids = <T extends { id: string }>(list: readonly T[]): T["id"][] => list.map((x) => x.id);
const pick = <T extends string>(value: string | null | undefined, allowed: readonly T[], fallback: T): T =>
  value && (allowed as readonly string[]).includes(value) ? (value as T) : fallback;

/** 주소의 ?쿼리에서 고른 구성을 읽습니다. 모르는 값 · 예전 요트 주소는 기본값으로(주소를 손으로 고쳐도 화면이 죽지 않게). */
export function parseChoice(get: (key: string) => string | null): YachtChoice {
  const d = DEFAULT_CHOICE;
  return {
    upper: pick(get("up"), ids(UPPER_OPTIONS), d.upper),
    seating: pick(get("seat"), ids(SEATING_OPTIONS), d.seating),
    boarding: pick(get("board"), ids(BOARDING_OPTIONS), d.boarding),
    charge: pick(get("charge"), ids(CHARGE_OPTIONS), d.charge),
  };
}

/** 고른 구성 → 주소의 ?쿼리. 새로고침해도 그대로 남게 주소에 담아 둡니다. */
export function choiceQuery(c: YachtChoice) {
  return `?${new URLSearchParams({ up: c.upper, seat: c.seating, board: c.boarding, charge: c.charge }).toString()}`;
}

/** 설계 옵션 칸: 설계를 크게 바꾸는 순서(화면에는 번호로만 보임) */
export const CHOICE_GROUPS = [
  { key: "charge", title: "충전 방식", list: CHARGE_OPTIONS },
  { key: "boarding", title: "승하선", list: BOARDING_OPTIONS },
  { key: "seating", title: "실내 좌석", list: SEATING_OPTIONS },
  { key: "upper", title: "위층", list: UPPER_OPTIONS },
] as const;

/** 고른 설계 선택마다 함께 검토할 것(설계 의뢰 메모에 들어감) */
export function reviewItems(c: YachtChoice): string[] {
  return CHOICE_GROUPS.map((g) => (g.list as readonly { id: string; review: string }[]).find((o) => o.id === c[g.key])?.review ?? "");
}

/**
 * 설계 단계와 산출물. shown = 이 페이지에서 개념으로 보여 주는 것(나머지는 학습용 범위 밖이라 이름만).
 * 전기추진 배터리 안전은 2025-05 개정 전기추진 선박기준을 따름(링크).
 */
export const DESIGN_STAGES = [
  {
    name: "기본설계",
    when: "선사의 운항 조건을 받은 뒤",
    outputs: ["일반배치도(GA)", "선형 · 주요 치수", "중량 · 복원성 예비 검토", "추진 동력 · 배터리 용량 검토", "충전 계통 개념"],
    shown: "일반배치도(GA)",
  },
  {
    name: "상세설계",
    when: "기본안이 정해진 뒤",
    outputs: ["구조도", "전기 · 추진 계통도", "배터리실 감지 · 소화 · 환기", "구명 · 소방 설비 배치"],
    shown: "",
  },
  { name: "도면 승인 · 검사", when: "짓기 전 · 짓는 동안", outputs: ["검사기관 도면 승인", "건조 중 검사 대응"], shown: "" },
  { name: "건조 감리", when: "조선소가 짓는 동안", outputs: ["도면대로 짓는지 현장 확인", "시운전 확인"], shown: "" },
] as const;

/** 설계 단계 근거 링크 */
export const STAGE_LINKS = [
  { label: "특구 공고: 실증 선박 설계 · 감리", href: "https://thevc.kr/grants/5793ffcf7c6abdb69d0849bb" },
  { label: "전기추진 선박기준 개정(2025-05)", href: "https://www.korea.kr/news/policyNewsView.do?newsId=148971354" },
] as const;

/** 설계를 시작하기 전에 선사가 정해 줘야 하는 운항 조건(설계 의뢰 메모의 빈칸). 값은 선사만 알 수 있어 비워 둠 */
export const BRIEF_CONDITIONS = ["노선 · 항해 구역", "하루 운항 횟수 · 회항 간격", "목표 정원", "충전 설비 위치 · 용량", "접안 부두 높이 · 조석 차"] as const;

/** 실제 상담은 이 사이트가 아니라 트윈쉽스 공식 홈페이지 문의 부분으로. 트윈쉽스가 만든 전기추진 쌍동선 영상을 함께 */
export const YACHT_CTA = {
  contact: { href: `${SITE}#contact-title`, label: "트윈쉽스에 문의하기" },
  video: VIDEO.beta6,
};

/**
 * '왜 레저관광선인가' 근거 카드. 모두 2026-12-08 에 원문을 열어 확인한 것만 둡니다.
 * quote 는 원문 문구를 짧게 줄인 것(지어낸 숫자 · 주장 없음).
 */
export const YACHT_BASIS = [
  {
    source: "제주특별자치도 공고 2025-3277 (2025-11-28)",
    title: "전기추진선박 충전인프라 규제자유특구 · 후보 과제",
    quote: "항만 충전 · 선박 간 충전을 실증하고, 실증 선박에 '레저관광선' 설계 · 감리 칸이 있어요.",
    // 제주도 누리집 게시 주소를 찾지 못해, 공고 원문 PDF 를 올려 둔 곳(THE VC 지원사업 게시)으로 엽니다.
    href: "https://thevc.kr/grants/5793ffcf7c6abdb69d0849bb",
  },
  {
    source: "트윈쉽스 공식 홈페이지 · 2025 → 2026",
    title: "해양레저선박 부분 특구사업자",
    quote: "전기추진 선박 실증과 보급 확산을 주도한다고 밝혔어요.",
    href: `${SITE}#strategy-title`,
  },
  {
    source: "트윈쉽스 공식 홈페이지 · Yacht & Leisure Design",
    title: "레저선 맞춤 설계",
    quote: "고속 제트보트부터 사용자 맞춤형 레저요트까지 디자인 · 상세설계를 한다고 소개해요.",
    href: SITE,
  },
] as const;
