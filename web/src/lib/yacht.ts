// 프라이빗 전기 요트 꾸미기 창(/yacht)의 선택지 · 주소 · 문의 링크. 화면 없이 테스트합니다(yacht.test.ts).
// - 해외 고급 레저 요트에서 흔한 "유형"(솔라 전기 쌍동선, 전기 데이 크루저)만 따랐고 특정 회사 모델을 따라 그리지 않았습니다.
// - 가격 · 가격대 · 성능 숫자는 적지 않습니다(지어낸 숫자가 되므로). 길이는 모형의 가정 치수입니다.
// - 색 값은 globals.css 의 --color-yacht-* 토큰 한 곳에만 두고, 여기서는 토큰 이름만 씁니다.

import { SITE, VIDEO } from "./twinships";

/** 색을 바꾸는 부위. 블렌더 재질 이름으로 3D 모형의 어느 면인지 찾습니다. */
export type Slot = "hull" | "accent" | "cushion" | "deck";

export type YachtSample = {
  slug: "solar_catamaran" | "electric_yacht";
  name: string;
  kind: string;
  lengthM: number; // 모형의 가정 길이(hulls.json 과 같음)
  summary: string;
  /** 부위별 블렌더 재질 이름. 빈 배열이면 그 배에는 없는 부위 */
  slots: Record<Slot, string[]>;
  /** 켜고 끌 수 있는 태양광 하드톱 묶음의 이름표(없으면 그 배는 고를 수 없음) */
  hardtopLabel?: string;
  /** 위층 · 객실 · 주방 · 선미 · 에너지 배치를 고를 수 있는 모형인지(블렌더에 고르는 부품이 들어 있는 쌍동선만) */
  layout: boolean;
};

export const YACHT_SAMPLES: YachtSample[] = [
  {
    slug: "solar_catamaran",
    name: "솔라 전기 파워 쌍동선",
    kind: "쌍동선 · 플라이브리지",
    lengthM: 18,
    summary: "두 선체 위에 넓은 살롱을 얹고, 지붕 전체를 태양광 하드톱으로 덮은 유형이에요. 앞 갑판 라운지 · 선미 수영 발판까지 넓게 쓰는 장거리 크루징형.",
    slots: { hull: ["요트_선체색"], accent: ["요트_포인트"], cushion: ["요트_쿠션"], deck: ["갑판_티크"] },
    hardtopLabel: "태양광 하드톱",
    layout: true,
  },
  {
    slug: "electric_yacht",
    name: "전기 데이 크루저",
    kind: "단동선 · 하드톱",
    lengthM: 14,
    summary: "하루 나들이용 단동 요트 유형이에요. 낮은 선실과 큰 선베드, 조용한 전기 추진으로 연안 · 섬 사이를 오가는 데 맞춰져 있어요.",
    // 이 모형은 선체와 선실 벽이 같은 흰 도장이라 선체색이 둘 다 바뀝니다. 포인트 띠는 없음
    slots: { hull: ["도장_흰색"], accent: [], cushion: ["선베드_짙은회색", "베개_회색", "쿠션"], deck: ["갑판_티크"] },
    layout: false,
  },
];

export type Swatch = { id: string; name: string; token: string };

/** 선체색: 고급 요트에서 많이 쓰는 차분한 도장색 */
export const HULL_COLORS: Swatch[] = [
  { id: "pearl", name: "펄 화이트", token: "--color-yacht-pearl" },
  { id: "navy", name: "딥 네이비", token: "--color-yacht-navy" },
  { id: "champagne", name: "샴페인", token: "--color-yacht-champagne" },
  { id: "graphite", name: "그라파이트", token: "--color-yacht-graphite" },
];

/** 포인트 띠 · 하드톱 테두리 */
export const ACCENT_COLORS: Swatch[] = [
  { id: "gold", name: "샴페인 골드", token: "--color-yacht-gold" },
  { id: "steel", name: "브러시드 스틸", token: "--color-yacht-steel" },
  { id: "black", name: "글로스 블랙", token: "--color-yacht-black" },
];

/** 쿠션 · 선베드 천 */
export const CUSHION_COLORS: Swatch[] = [
  { id: "linen", name: "리넨", token: "--color-yacht-linen" },
  { id: "sand", name: "샌드", token: "--color-yacht-sand" },
  { id: "charcoal", name: "차콜", token: "--color-yacht-charcoal" },
];

/** 갑판 바닥. teak 는 모형의 원래 나무 무늬를 그대로 씁니다(token 없음) */
export const DECK_FINISHES = [
  { id: "teak", name: "티크 원목" },
  { id: "white", name: "화이트 합성 갑판", token: "--color-yacht-deck-white" },
] as const;

export const SCENES = [
  { id: "day", name: "제주 한낮" },
  { id: "dusk", name: "노을 무렵" },
] as const;

// ── 배치 · 구성: 주문 제작 쌍동선에서 실제로 고르는 항목(해외 Silent Yachts · Sunreef 사례 조사, 숫자는 넣지 않음) ──
// hint 는 고른 칸 아래에 보여 주는 한 줄 설명. 3D 에 바로 보이는 것(위층 · 선미 · 날개)과 실내 배치 보기에 보이는 것(객실 · 주방 · 발전기)이 있음

/** 위층(플라이브리지) 구성 */
export const UPPER_OPTIONS = [
  { id: "hardtop", name: "태양광 하드톱", hint: "옆이 트인 플라이브리지 위를 태양광 지붕이 덮어요." },
  { id: "skylounge", name: "유리 스카이 라운지", hint: "위층을 짙은 유리로 둘러 막아, 날씨와 상관없이 쓰는 라운지로." },
  { id: "open", name: "오픈 플라이브리지", hint: "지붕 없이 하늘이 열린 위층. 태양광은 줄어요." },
] as const;

/** 객실 구성(두 선체 안) */
export const CABIN_OPTIONS = [
  { id: "owner3", name: "오너 전용 선체", hint: "한쪽 선체 전체를 오너 침실 · 서재 · 큰 욕실로, 다른 쪽에 게스트 객실 둘." },
  { id: "four", name: "객실 4개", hint: "선체마다 앞뒤로 객실 두 개, 객실마다 욕실이 붙어요." },
  { id: "fourcrew", name: "객실 4개 + 승무원실", hint: "뱃머리에 승무원(선장 · 셰프) 방을 더해요. 손님 공간과 따로 갑판 해치로 드나들어요." },
] as const;

/** 주방 위치 */
export const GALLEY_OPTIONS = [
  { id: "up", name: "살롱 주방", hint: "살롱과 한 공간이라 요리하며 함께 어울려요." },
  { id: "down", name: "선체 안 주방", hint: "살롱이 넓어지는 대신 한쪽 뒤 객실 · 욕실 자리가 주방이 되어 객실이 하나 줄어요." },
] as const;

/** 선미(배 뒤) */
export const STERN_OPTIONS = [
  { id: "swim", name: "고정 수영 발판", hint: "선체마다 계단식 수영 발판 · 사다리, 가운데는 작은 보트(텐더)를 올려 두는 자리." },
  // 현업 옵션 이름. 발판이 물속까지 내려가 텐더를 띄우고 수영 발판이 됨. 배 뒤로 튀어나와 전체 길이가 늘어남
  { id: "platform", name: "유압 승강 플랫폼", hint: "두 선체 뒤를 잇는 넓은 발판이 물속까지 내려가 텐더를 띄우고 수영 발판이 돼요. 배 전체 길이가 약 1.5m 늘어나요(가정)." },
] as const;

/** 에너지 구성 */
export const ENERGY_OPTIONS = [
  { id: "solar", name: "태양광", hint: "지붕 태양광 + 배터리로만 조용히 다녀요." },
  // 실제 판매 옵션으로 확인하지 못해 '개념'으로 표시(현업 점검 4단계)
  { id: "wings", name: "태양광 확장 패널(개념)", hint: "지붕 양옆으로 태양광 판을 펼치는 개념 옵션이에요. 실제 판매 사례로는 확인하지 못했어요(지붕이 있을 때만)." },
  { id: "generator", name: "태양광 + 보조 발전기", hint: "흐린 날 · 먼 바다를 위해 배터리를 채우는 발전기를 실어요." },
] as const;

type Id<T extends readonly { id: string }[]> = T[number]["id"];

export type YachtChoice = {
  sample: YachtSample["slug"];
  upper: Id<typeof UPPER_OPTIONS>;
  cabins: Id<typeof CABIN_OPTIONS>;
  galley: Id<typeof GALLEY_OPTIONS>;
  stern: Id<typeof STERN_OPTIONS>;
  energy: Id<typeof ENERGY_OPTIONS>;
  hull: string;
  accent: string;
  cushion: string;
  deck: (typeof DECK_FINISHES)[number]["id"];
  scene: (typeof SCENES)[number]["id"];
};

export const DEFAULT_CHOICE: YachtChoice = {
  sample: "solar_catamaran",
  upper: "hardtop",
  cabins: "four",
  galley: "up",
  stern: "swim",
  energy: "solar",
  hull: "pearl",
  accent: "gold",
  cushion: "linen",
  deck: "teak",
  scene: "day",
};

/** 함께 고를 수 없는 것을 바로잡습니다: 지붕이 없으면 태양광 날개를 달 곳이 없음 */
export function normalizeChoice(c: YachtChoice): YachtChoice {
  return c.upper === "open" && c.energy === "wings" ? { ...c, energy: "solar" } : c;
}

/** 그 선택에서 막아 둘 칸(화면에서 회색으로) */
export function isDisabled(c: YachtChoice, group: "energy", id: string) {
  return group === "energy" && id === "wings" && c.upper === "open";
}

/** 3D 모형에서 하드톱(지붕)을 보일지 */
export const showHardtop = (c: YachtChoice) => c.upper !== "open";

/** 블렌더에서 option="..." 을 붙인 부품 묶음 중 보일 것(tools/build_ships_blender.py 의 이름과 같음) */
export function visibleOptions(c: YachtChoice): Set<string> {
  const on = new Set<string>([c.stern === "platform" ? "stern_platform" : "stern_swim"]);
  if (c.upper === "skylounge") on.add("upper_glass");
  if (c.energy === "wings" && showHardtop(c)) on.add("solar_wings");
  return on;
}

/** 이 항목을 바꾸면 실내(객실 · 주방 · 발전기)를 보여 줘야 하는지 → 화면이 실내 배치 보기로 바뀜 */
export const INTERIOR_KEYS: (keyof YachtChoice)[] = ["cabins", "galley"];
export const isInteriorChange = (next: Partial<YachtChoice>) =>
  INTERIOR_KEYS.some((k) => k in next) || next.energy === "generator";

export const sampleOf = (slug: string) => YACHT_SAMPLES.find((s) => s.slug === slug) ?? YACHT_SAMPLES[0];

/** 그 배에 그 부위가 있는지(없으면 화면에서 고르는 칸을 막음) */
export const hasSlot = (sample: YachtSample, slot: Slot) => sample.slots[slot].length > 0;

/**
 * 3D 재질 이름 → 부위. 블렌더에서 그늘을 구울 때 재질이 부품마다 복사되어 '요트_선체색.001' 처럼 끝에 번호가 붙으므로 떼고 비교합니다.
 * '쿠션' 이 '쿠션_주황' 에 걸리지 않도록 앞부분이 아니라 이름 전체로 비교합니다.
 */
export function slotOf(sample: YachtSample, materialName: string): Slot | null {
  const base = materialName.replace(/\.\d+$/, "");
  for (const slot of Object.keys(sample.slots) as Slot[]) {
    if (sample.slots[slot].includes(base)) return slot;
  }
  return null;
}

const ids = <T extends { id: string }>(list: readonly T[]): T["id"][] => list.map((x) => x.id);
const pick = <T extends string>(value: string | null | undefined, allowed: readonly T[], fallback: T): T =>
  value && (allowed as readonly string[]).includes(value) ? (value as T) : fallback;

/** 주소의 ?쿼리에서 꾸민 요트를 읽습니다. 모르는 값은 기본값으로(주소를 손으로 고쳐도 화면이 죽지 않게). */
export function parseChoice(get: (key: string) => string | null): YachtChoice {
  const d = DEFAULT_CHOICE;
  return normalizeChoice({
    sample: pick(get("s"), YACHT_SAMPLES.map((s) => s.slug), d.sample),
    hull: pick(get("hull"), ids(HULL_COLORS), d.hull),
    accent: pick(get("accent"), ids(ACCENT_COLORS), d.accent),
    cushion: pick(get("cushion"), ids(CUSHION_COLORS), d.cushion),
    deck: pick(get("deck"), ids(DECK_FINISHES), d.deck),
    upper: pick(get("up"), ids(UPPER_OPTIONS), d.upper),
    cabins: pick(get("cab"), ids(CABIN_OPTIONS), d.cabins),
    galley: pick(get("galley"), ids(GALLEY_OPTIONS), d.galley),
    stern: pick(get("stern"), ids(STERN_OPTIONS), d.stern),
    energy: pick(get("energy"), ids(ENERGY_OPTIONS), d.energy),
    scene: pick(get("scene"), ids(SCENES), d.scene),
  });
}

/** 꾸민 요트 → 주소의 ?쿼리. 새로고침해도 고른 요트가 그대로 남게 주소에 담아 둡니다. */
export function choiceQuery(c: YachtChoice) {
  const p = new URLSearchParams({
    s: c.sample,
    up: c.upper,
    cab: c.cabins,
    galley: c.galley,
    stern: c.stern,
    energy: c.energy,
    hull: c.hull,
    accent: c.accent,
    cushion: c.cushion,
    deck: c.deck,
    scene: c.scene,
  });
  return `?${p.toString()}`;
}

/** 실제 상담은 이 사이트가 아니라 트윈쉽스 공식 홈페이지 문의 부분으로. 트윈쉽스가 만든 전기추진 쌍동선 영상을 함께 */
export const YACHT_CTA = {
  contact: { href: `${SITE}#contact-title`, label: "트윈쉽스에 문의하기" },
  video: VIDEO.beta6,
};

/** 고른 색 · 바닥의 토큰. 부위가 없거나 원래 무늬(티크)를 쓰면 null */
export function slotToken(c: YachtChoice, slot: Slot): string | null {
  if (slot === "hull") return HULL_COLORS.find((x) => x.id === c.hull)?.token ?? null;
  if (slot === "accent") return ACCENT_COLORS.find((x) => x.id === c.accent)?.token ?? null;
  if (slot === "cushion") return CUSHION_COLORS.find((x) => x.id === c.cushion)?.token ?? null;
  const deck = DECK_FINISHES.find((x) => x.id === c.deck);
  return deck && "token" in deck ? deck.token : null;
}
