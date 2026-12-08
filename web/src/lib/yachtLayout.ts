// 전기 레저관광선(쌍동선) 배치를 "구역 상자"로 계산합니다. 3D 의 '실내 배치 보기'와 배치도(yachtPlan)가 이 상자를 그립니다.
// - 실제 설계가 아니라, 섬 노선 관광선에서 흔한 배치 방식을 보여 주는 개념도입니다.
// - 12-08 전면 교체: 개인 요트(선체 안 객실 · 욕실 · 승무원실 · 계단) → 관광선.
//   손님은 주갑판 객실(좌석)과 위층 전망 갑판에만 있고, 선체 안은 손님이 내려가지 않는 기계 공간(전동기 · 배터리 · 탱크 · 창고)입니다.
//   선체 안은 갑판 해치로만 드나들어요. 조타실은 위층 앞.
// - 좌석 수 · 정원(태울 수 있는 사람 수)은 세지 않습니다. 정원은 안전검사에서 정해져요(지어낸 숫자가 되지 않게).
// - 선체 방 폭은 hulls.json 선형으로 그 높이 · 위치의 선체 안쪽 폭을 재서 정하므로, 상자가 선체 밖으로 삐져나오지 않습니다.
// 좌표: 모형과 같음(x 길이 +뱃머리, y 위, z 폭 +우현). 단위 미터. 블렌더 tour_catamaran 의 치수와 같은 식을 씁니다.
import hulls from "./hulls.json";
import { halfBreadth, keelY, sAt, sectionPoints, widthAtLevel, type HullParams } from "./hullForm";
import type { YachtChoice } from "./yacht";

/** cabin 객실 바닥 · seat 좌석 · head 화장실 · store 보관 · deck 열린 갑판 · helm 조타실 · tech 전동기 · 배터리 · tank 탱크 · void 빈 수밀 구획 */
export type ZoneKind = "cabin" | "seat" | "head" | "store" | "deck" | "helm" | "tech" | "tank" | "void";

export type Zone = {
  kind: ZoneKind;
  /** 빈 글자면 이름표를 달지 않음(좌석 줄처럼 같은 것이 여럿일 때) */
  label: string;
  min: [number, number, number];
  max: [number, number, number];
};

const HULL = hulls.tour_catamaran as HullParams;
export const OFF = HULL.spacing ?? 3.2; // 선체 가운데선 → 배 가운데선 거리
export const FLOOR = -0.4; // 선체 안 바닥 높이(물 아래, 용골 위)
export const ROOF = HULL.freeboard - 0.1; // 선체 안 천장(선체 갑판 바로 아래)
export const SALON_Y = HULL.freeboard + 0.12; // 브리지덱(주갑판) 높이 — 블렌더 모형의 Y 와 같은 식
/** 위층 바닥 높이: 객실 높이 2.2 · 지붕 두께 0.2 (블렌더 FY 와 같은 식) */
export const UPPER_Y = SALON_Y + 2.2 - 0.01 + 0.2;
/** 브리지덱 폭(블렌더 BW) */
export const BW = 2 * (OFF + 0.55);
/** 객실 안쪽 반폭: 블렌더 객실 벽(브리지덱 폭 - 0.1)의 안쪽 */
export const SALON_HALF = OFF + 0.55 - 0.2;
/** 객실 앞뒤 끝(블렌더 cx0 · cx1) */
export const CABIN_X: [number, number] = [-5.4, 4.0];
/** 위층 조타실(블렌더 whx0 · whx1 · ww) */
export const WHEELHOUSE = { x0: 0.0, x1: 2.55, half: 1.7 };
const GAP = 0.08; // 이웃한 칸 사이 틈(벽 자리)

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
  return Math.max(0.2, Math.min(at(x0), at(x1), at((x0 + x1) / 2)) - 0.08);
}

/** side: +1 우현 선체, -1 좌현 선체 */
function room(kind: ZoneKind, label: string, side: 1 | -1, x0: number, x1: number): Zone {
  const w = innerHalfWidth(x0, x1);
  const z = side * OFF;
  return { kind, label, min: [x0 + GAP / 2, FLOOR, z - w], max: [x1 - GAP / 2, ROOF, z + w] };
}

/** 주갑판 위 구역: 얇은 판(h)으로 바닥에 깔아 보여 줌. 바닥 판 위에 얹는 것(화장실 · 좌석)은 판보다 두껍게 해 겹친 면이 지글거리지 않게 */
function deckZone(kind: ZoneKind, label: string, x0: number, x1: number, z0: number, z1: number, h = 0.18): Zone {
  return { kind, label, min: [x0, SALON_Y + 0.02, z0], max: [x1, SALON_Y + 0.02 + h, z1] };
}

// 선체 안 길이 방향 칸(뒤 → 앞): 전동기실 | 배터리실 | 가운데 칸(우현 창고 · 좌현 오수 탱크) | 앞 수밀 구획
const MOTOR: [number, number] = [-6.6, -4.8];
const BATTERY: [number, number] = [-4.8, -0.8];
const MID: [number, number] = [-0.8, 2.4];
const BOW: [number, number] = [2.4, 6.0];

/** 극장식 좌석 줄의 뒤쪽 x(앞을 봄). 뒤 모서리 화장실 앞에서 시작해 앞 구명조끼 보관함 뒤에서 끝남 */
export const THEATER_ROWS = Array.from({ length: 9 }, (_, i) => -3.9 + i * 0.8);
/** 테이블 좌석 묶음의 가운데 x(창가 양쪽) */
export const TABLE_GROUPS = [-3.1, -1.2, 0.7];

/** 객실 좌석: 극장식은 가운데 통로를 둔 줄 좌석, 테이블은 창가에 탁자 + 마주 보는 벤치 */
export function seatZones(seating: YachtChoice["seating"]): Zone[] {
  const sz = SALON_HALF;
  const out: Zone[] = [];
  if (seating === "theater") {
    for (const x of THEATER_ROWS) {
      out.push(deckZone("seat", "", x, x + 0.5, -sz + 0.2, -0.6, 0.45), deckZone("seat", "", x, x + 0.5, 0.6, sz - 0.2, 0.45));
    }
  } else {
    for (const x of TABLE_GROUPS) {
      for (const s of [1, -1]) {
        const [z0, z1] = s > 0 ? [sz - 1.3, sz - 0.15] : [-sz + 0.15, -sz + 1.3];
        out.push(deckZone("seat", "", x - 0.9, x - 0.45, z0, z1, 0.45), deckZone("store", "", x - 0.35, x + 0.35, z0, z1, 0.72), deckZone("seat", "", x + 0.45, x + 0.9, z0, z1, 0.45));
      }
    }
  }
  return out;
}

type Layout = Pick<YachtChoice, "seating">;

export const cabinLabel = (seating: YachtChoice["seating"]) => (seating === "theater" ? "객실 · 극장식 좌석" : "객실 · 테이블 좌석");

/** 고른 구성 → 구역 상자 목록 */
export function layoutZones(c: Layout): Zone[] {
  const sz = SALON_HALF;
  const deckHalf = BW / 2 - 0.15;
  const zones: Zone[] = [
    // 주갑판: 객실(통유리) · 뒤 모서리 화장실 둘 · 앞 구명조끼 보관함 · 뒤 승하선 갑판 · 앞 갑판(승무원 계류 작업)
    deckZone("cabin", cabinLabel(c.seating), CABIN_X[0] + 0.1, CABIN_X[1] - 0.2, -sz, sz, 0.06),
    deckZone("head", "화장실", CABIN_X[0] + 0.1, -4.2, sz - 1.2, sz),
    deckZone("head", "화장실", CABIN_X[0] + 0.1, -4.2, -sz, -sz + 1.2),
    deckZone("store", "구명조끼 보관", 3.0, 3.8, -sz, -sz + 0.7),
    deckZone("deck", "승하선 · 대기 갑판", -8.3, CABIN_X[0] - 0.1, -deckHalf, deckHalf, 0.04),
    deckZone("deck", "앞 갑판 · 계류", CABIN_X[1] + 0.1, 6.4, -(BW / 2 - 0.4), BW / 2 - 0.4, 0.04),
    // 위층 앞 조타실(손님 객실 앞 시야를 가리지 않게 위층에)
    { kind: "helm", label: "조타실 (위층)", min: [WHEELHOUSE.x0 + 0.05, UPPER_Y + 0.02, -WHEELHOUSE.half + 0.05], max: [WHEELHOUSE.x1 - 0.05, UPPER_Y + 0.2, WHEELHOUSE.half - 0.05] },
    ...seatZones(c.seating),
  ];
  // 선체 안: 손님이 내려가지 않는 기계 공간(갑판 해치로 드나듦)
  for (const s of [1, -1] as const) {
    zones.push(room("tech", "전동기실", s, ...MOTOR), room("tech", "배터리실", s, ...BATTERY));
    zones.push(s > 0 ? room("store", "구명설비 · 예비품", s, ...MID) : room("tank", "오수 탱크", s, ...MID));
    zones.push(room("void", "앞 수밀 구획", s, ...BOW));
  }
  return zones;
}

/** 배치 한 줄 요약: "객실 · 극장식 좌석 · 화장실 2 · 위층 조타실 · 전망 갑판 · 선체 배터리실 2". 숫자는 고른 배치에서 센 칸만(정원은 세지 않음) */
export function layoutSummary(c: Layout) {
  const zones = layoutZones(c);
  const toilets = zones.filter((z) => z.kind === "head").length;
  const batteries = zones.filter((z) => z.label === "배터리실").length;
  return [cabinLabel(c.seating), `화장실 ${toilets}`, "위층 조타실 · 전망 갑판", `선체 배터리실 ${batteries}`].join(" · ");
}

/** 이름표를 작게 보여 줄 보조 구역: 큰 칸 이름이 묻히지 않게 */
export const MINOR_ZONES = new Set<ZoneKind>(["head", "store", "void", "tank"]);

/** 구역 색 토큰(globals.css) */
export const ZONE_TOKENS: Record<ZoneKind, string> = {
  cabin: "--color-yacht-zone-cabin",
  seat: "--color-yacht-zone-seat",
  head: "--color-yacht-zone-head",
  store: "--color-yacht-zone-store",
  deck: "--color-yacht-zone-deck",
  helm: "--color-yacht-zone-helm",
  tech: "--color-yacht-zone-tech",
  tank: "--color-yacht-zone-tank",
  void: "--color-yacht-zone-void",
};
