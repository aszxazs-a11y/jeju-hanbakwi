// 쌍동선 실내 배치를 "구역 상자"로 계산합니다. 3D 의 '실내 배치 보기'가 이 상자를 그립니다.
// - 실제 설계가 아니라, 주문 제작 파워 쌍동선에서 흔한 배치 방식을 보여 주는 개념도입니다.
// - 12-04 현업 점검 2단계: 객실마다 욕실(헤드), 살롱에서 선체로 내려가는 계단, 실내 조타석, 오너 선체(침실 · 서재 · 큰 욕실),
//   갑판 해치로 따로 드나드는 승무원실 · 기관실, 뱃머리 창고를 넣었습니다. 사양은 현업처럼 '객실 · 욕실 · 게스트' 로 셉니다.
// - 상자 폭은 hulls.json 선형으로 그 높이 · 위치의 선체 안쪽 폭을 재서 정하므로, 상자가 선체 밖으로 삐져나오지 않습니다.
// 좌표: 모형과 같음(x 길이 +뱃머리, y 위, z 폭 +우현). 단위 미터.
import hulls from "./hulls.json";
import { halfBreadth, keelY, sAt, sectionPoints, widthAtLevel, type HullParams } from "./hullForm";
import type { YachtChoice } from "./yacht";

export type ZoneKind = "owner" | "guest" | "head" | "stairs" | "office" | "galley" | "crew" | "store" | "tech" | "generator" | "salon" | "helm";

export type Zone = {
  kind: ZoneKind;
  label: string;
  min: [number, number, number];
  max: [number, number, number];
};

const HULL = hulls.solar_catamaran as HullParams;
export const OFF = HULL.spacing ?? 3.2; // 선체 가운데선 → 배 가운데선 거리
// 12-04 현업 점검: 쌍동선 선체 방은 바닥을 물 아래로 내려 서서 다닐 높이를 만듦(전에는 바닥 0.05 · 천장 1.25 로 1.2m 뿐이었음)
export const FLOOR = -0.4; // 선체 안 바닥 높이(물 아래, 용골 -0.9 위 0.5m 는 바닥 밑 공간)
export const ROOF = HULL.freeboard - 0.1; // 선체 안 방 천장(선체 갑판 바로 아래)
export const SALON_Y = HULL.freeboard + 0.12; // 브리지덱(살롱 바닥) 높이 — 블렌더 모형의 Y 와 같은 식
const GAP = 0.08; // 이웃한 방 사이 틈(벽 자리)
/** 살롱 안쪽 반폭: 블렌더 살롱 벽(브리지덱 폭 2×(간격+0.55) - 0.1)의 안쪽 */
export const SALON_HALF = OFF + 0.55 - 0.2;

/** x 위치 · 높이 y 에서 선체 안쪽 반폭(선체 두께 0.08 을 뺌). 단면 밖이면 0 */
export function innerHalfWidthAt(x: number, y: number) {
  const w = widthAtLevel(sectionPoints(HULL, sAt(HULL, x)), y);
  return w === null ? 0 : Math.max(0, w - 0.08);
}

/** 선체 안에서 x0~x1 · FLOOR~ROOF 상자가 들어갈 반폭: 두 끝 · 바닥 높이에서 잰 안쪽 폭 중 좁은 쪽 */
export function innerHalfWidth(x0: number, x1: number) {
  const at = (x: number) => {
    const s = sAt(HULL, x);
    const level = Math.max(FLOOR, keelY(HULL, s) + 0.15);
    return widthAtLevel(sectionPoints(HULL, s), level) ?? halfBreadth(HULL, s) * 0.5;
  };
  return Math.max(0.2, Math.min(at(x0), at(x1), at((x0 + x1) / 2)) - 0.08); // 선체 두께만큼 안쪽으로
}

/** side: +1 우현 선체, -1 좌현 선체 */
function room(kind: ZoneKind, label: string, side: 1 | -1, x0: number, x1: number): Zone {
  const w = innerHalfWidth(x0, x1);
  const z = side * OFF;
  return { kind, label, min: [x0 + GAP / 2, FLOOR, z - w], max: [x1 - GAP / 2, ROOF, z + w] };
}

/** 살롱(브리지덱) 위 평평한 구역: 얇은 판으로 바닥에 깔아 보여 줌. 살롱 위에 얹는 구역(조타석 · 주방)은 판보다 두껍게 해 겹친 면이 지글거리지 않게 */
function deckZone(kind: ZoneKind, label: string, x0: number, x1: number, z0: number, z1: number, h = 0.18): Zone {
  return { kind, label, min: [x0, SALON_Y + 0.02, z0], max: [x1, SALON_Y + 0.02 + h, z1] };
}

// 선체 안 길이 방향 칸(뒤 → 앞). 쌍동선 선체의 흔한 순서:
// 기관실(갑판 해치) | 뒤 객실 | 뒤 욕실 | 계단(살롱에서 내려옴) | 앞 욕실 | 앞 객실 | 뱃머리(창고 또는 승무원실)
const TECH: [number, number] = [-6.6, -3.4];
const AFT_CABIN: [number, number] = [-3.4, -1.0];
const AFT_HEAD: [number, number] = [-1.0, 0.0];
const STAIRS: [number, number] = [0.0, 1.0];
const FWD_HEAD: [number, number] = [1.0, 2.0];
const FWD_CABIN: [number, number] = [2.0, 4.4];
const BOW: [number, number] = [4.4, 6.0];

type Layout = Pick<YachtChoice, "cabins" | "galley" | "energy">;

/** 고른 배치 → 구역 상자 목록 */
export function layoutZones(c: Layout): Zone[] {
  // 살롱(주갑판)
  const sz = SALON_HALF;
  const zones: Zone[] = [deckZone("salon", "살롱", -4.6, 2.3, -sz, sz, 0.06)];
  // 파워 쌍동선은 살롱 앞 실내 조타석 + 플라이브리지 조타석 두 곳에서 몰 수 있게 하는 경우가 흔함(선체로 내려가는 계단 앞)
  zones.push(deckZone("helm", "실내 조타석", 1.1, 2.3, sz - 1.3, sz));
  if (c.galley === "up") zones.push(deckZone("galley", "살롱 주방", -3.0, -0.6, sz - 1.1, sz));

  // 우현(+1) 선체
  if (c.cabins === "owner3") {
    // 오너 선체: 넓은 침실 → 계단 → 서재 · 드레스룸 → 큰 욕실(샤워 · 욕조 자리)
    zones.push(
      room("owner", "오너 침실", 1, AFT_CABIN[0], AFT_HEAD[1]),
      room("stairs", "계단", 1, ...STAIRS),
      room("office", "서재 · 드레스룸", 1, FWD_HEAD[0], 2.6),
      room("head", "오너 욕실", 1, 2.6, FWD_CABIN[1]),
    );
  } else {
    zones.push(
      room("owner", "오너 객실", 1, ...AFT_CABIN),
      room("head", "욕실", 1, ...AFT_HEAD),
      room("stairs", "계단", 1, ...STAIRS),
      room("head", "욕실", 1, ...FWD_HEAD),
      room("guest", "게스트 객실", 1, ...FWD_CABIN),
    );
  }
  zones.push(room("store", "앞 창고", 1, ...BOW));

  // 좌현(-1) 선체: 주방을 아래로 두면 뒤 객실 + 욕실 자리가 주방이 됨(객실 하나 줄어듦)
  if (c.galley === "down") zones.push(room("galley", "선체 주방", -1, AFT_CABIN[0], AFT_HEAD[1]));
  else zones.push(room("guest", "게스트 객실", -1, ...AFT_CABIN), room("head", "욕실", -1, ...AFT_HEAD));
  zones.push(room("stairs", "계단", -1, ...STAIRS), room("head", "욕실", -1, ...FWD_HEAD), room("guest", "게스트 객실", -1, ...FWD_CABIN));
  // 승무원실: 손님 공간과 따로, 뱃머리 갑판 해치로 드나들고 작은 욕실이 붙음
  zones.push(c.cabins === "fourcrew" ? room("crew", "승무원실 · 해치 출입", -1, ...BOW) : room("store", "앞 창고", -1, ...BOW));

  // 기관실(선체마다, 뒤 갑판 해치로 드나듦): 배터리 · 전기 모터. 보조 발전기는 우현 기관실 뒤쪽
  if (c.energy === "generator") {
    zones.push(room("generator", "보조 발전기", 1, TECH[0], -5.2), room("tech", "기관실 · 배터리", 1, -5.2, TECH[1]));
  } else {
    zones.push(room("tech", "기관실 · 배터리", 1, ...TECH));
  }
  zones.push(room("tech", "기관실 · 배터리", -1, ...TECH));
  return zones;
}

/** 잠자는 방(오너 + 게스트) 수. 승무원실은 따로 셈 */
export const cabinCount = (zones: Zone[]) => zones.filter((z) => z.kind === "owner" || z.kind === "guest").length;

/** 현업 사양 표기: 객실 · 욕실 · 게스트(객실마다 2명) · 승무원실 여부. 모두 고른 배치에서 세는 숫자(지어낸 값 아님) */
export function layoutSpec(c: Layout) {
  const zones = layoutZones(c);
  const cabins = cabinCount(zones);
  return { cabins, heads: zones.filter((z) => z.kind === "head").length, guests: cabins * 2, crew: zones.some((z) => z.kind === "crew") };
}

/** 배치 한 줄 요약: "객실 4 · 욕실 4 · 게스트 8명 · 살롱 주방 · 승무원실" */
export function layoutSummary(c: Layout) {
  const sp = layoutSpec(c);
  const parts = [`객실 ${sp.cabins}`, `욕실 ${sp.heads}`, `게스트 ${sp.guests}명`, c.galley === "up" ? "살롱 주방" : "선체 주방"];
  if (sp.crew) parts.push("승무원실");
  if (c.energy === "generator") parts.push("보조 발전기");
  return parts.join(" · ");
}

/** 이름표를 작게 보여 줄 보조 구역(욕실 · 계단 · 창고): 큰 방 이름이 묻히지 않게 */
export const MINOR_ZONES = new Set<ZoneKind>(["head", "stairs", "store"]);

/** 구역 색 토큰(globals.css) */
export const ZONE_TOKENS: Record<ZoneKind, string> = {
  owner: "--color-yacht-zone-owner",
  guest: "--color-yacht-zone-guest",
  galley: "--color-yacht-zone-galley",
  crew: "--color-yacht-zone-crew",
  tech: "--color-yacht-zone-tech",
  generator: "--color-yacht-zone-generator",
  salon: "--color-yacht-zone-salon",
  head: "--color-yacht-zone-head",
  stairs: "--color-yacht-zone-stairs",
  office: "--color-yacht-zone-office",
  store: "--color-yacht-zone-store",
  helm: "--color-yacht-zone-helm",
};
