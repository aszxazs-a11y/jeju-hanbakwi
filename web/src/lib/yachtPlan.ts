// 전기 레저관광선 배치도(GA, General Arrangement) 계산 — 현업 선박 설계 자료처럼 층별 2D 평면 세 장을 만듭니다.
//   ① 위층(조타실 · 전망 갑판 벤치 · 구명뗏목 · 태양광 지붕)  ② 주갑판(객실 좌석 · 화장실 · 승하선 갑판 · 승하선 방식 · 충전구 · 앞 갑판)
//   ③ 선체(손님이 내려가지 않는 기계 공간: 전동기실 · 배터리실 · 창고 · 오수 탱크 · 수밀 구획)
// - 칸 배치는 lib/yachtLayout 의 구역을 그대로 쓰고, 선체 윤곽은 hulls.json 선형에서 잽니다(3D · 도면이 항상 같음).
// - 가구 · 설비는 현업 GA 관례 기호로: 좌석(등받이 선), 변기 · 세면대, 계단(디딤판 + 화살표), 해치(점선 X), 배터리(사각 묶음).
// - 그림 좌표는 미터. 위에서 내려다보고 뱃머리가 오른쪽 → 우현(+z)이 아래쪽. 화면은 SVG 의 x = 길이, y = z 로 그대로 씁니다.
// 학습용 개념 도면이며 실제 설계가 아닙니다. 좌석 · 벤치 줄은 모양을 보여 주는 개념 배치이고 정원을 뜻하지 않아요.
import hulls from "./hulls.json";
import { sAt, sectionPoints, type HullParams } from "./hullForm";
import type { YachtChoice } from "./yacht";
import { BW, CABIN_X, FLOOR, innerHalfWidthAt, layoutZones, OFF, WHEELHOUSE, type Zone, type ZoneKind } from "./yachtLayout";

const HULL = hulls.tour_catamaran as HullParams;
const HALF_L = HULL.length / 2;
/** 블렌더 모형과 같은 식: 객실 벽 반폭 · 위층 바닥 앞뒤 끝 · 위층 난간 자리 */
const HW = (BW - 0.1) / 2;
const UX0 = CABIN_X[0] - 0.6;
const UX1 = CABIN_X[1] - 1.15;
const RZ = HW + 0.1 - 0.15;
/** 뒤 갑판 → 위층 계단(좌현 뒤) */
const STAIR = { x0: -8.3, x1: -5.95, z0: -(RZ - 0.55) - 0.45, z1: -(RZ - 0.55) + 0.45, side: -1 as const };
/** 위층 벤치 줄의 x(블렌더와 같음) */
export const BENCH_ROWS = [-5.3, -4.4, -3.5, -2.6, -1.7];
/** 선체 방 평면을 자르는 높이: 바닥 + 0.5(허리 아래에서 자른 단면) */
export const PLAN_CUT = FLOOR + 0.5;

export type Pt = [number, number]; // [x, z]
export type Prim =
  | { t: "poly"; pts: Pt[]; closed?: boolean; style: Style }
  | { t: "circle"; x: number; z: number; r: number; style: Style }
  | { t: "text"; x: number; z: number; text: string; size?: number; minor?: boolean };
/** hull 선체 윤곽 · wall 벽 · furn 가구 · dash 위에 있는 것(점선) · arrow 화살표 · fill:종류 = 칸 바탕색 */
export type Style = "hull" | "wall" | "furn" | "dash" | "arrow" | `fill:${ZoneKind}`;

export type Plan = { id: "upper" | "main" | "lower"; ko: string; en: string; prims: Prim[] };

type R = { x0: number; x1: number; z0: number; z1: number; side: 1 | -1 };

const rect = (x0: number, x1: number, z0: number, z1: number, style: Style): Prim => ({
  t: "poly",
  pts: [
    [x0, z0],
    [x1, z0],
    [x1, z1],
    [x0, z1],
  ],
  closed: true,
  style,
});
const line = (pts: Pt[], style: Style = "furn"): Prim => ({ t: "poly", pts, style });
const text = (x: number, z: number, t: string, size = 0.3, minor = false): Prim => ({ t: "text", x, z, text: t, size, minor });

/** 선체 갑판 가장자리(현측) 반폭 */
export function gunwaleHalf(x: number) {
  const sec = sectionPoints(HULL, sAt(HULL, Math.max(-HALF_L, Math.min(HALF_L, x))));
  return sec[sec.length - 1][0];
}
/** 선체 바깥 옆 갑판 난간 자리(블렌더 zg) */
const railZ = (x: number) => OFF + gunwaleHalf(x) - 0.12;

/** 선체 하나의 윤곽선(위에서 본 모양). inner: 자르는 높이 단면의 안쪽 선 */
function hullOutline(side: 1 | -1, inner: boolean): Pt[] {
  const xs: number[] = [];
  for (let x = -HALF_L; x <= HALF_L + 1e-9; x += 0.25) xs.push(x);
  const half = (x: number) => (inner ? innerHalfWidthAt(x, PLAN_CUT) : gunwaleHalf(x));
  const top = xs.map((x): Pt => [x, side * OFF - half(x)]);
  const bottom = xs.map((x): Pt => [x, side * OFF + half(x)]).reverse();
  return [...top, ...bottom].filter((p) => Number.isFinite(p[1]));
}
const hulls2 = (): Prim[] => ([1, -1] as const).map((s) => ({ t: "poly", pts: hullOutline(s, false), closed: true, style: "hull" }));

/** 선체 방을 평면 자르는 높이에서 본 사각형: 두 끝에서 잰 선체 안 폭 중 좁은 쪽 */
export function roomRect(z: Zone): R {
  const zc = (z.min[2] + z.max[2]) / 2;
  const w = Math.min(innerHalfWidthAt(z.min[0] + 0.05, PLAN_CUT), innerHalfWidthAt(z.max[0] - 0.05, PLAN_CUT));
  return { x0: z.min[0], x1: z.max[0], z0: zc - w, z1: zc + w, side: Math.sign(zc) as 1 | -1 };
}
/** 갑판 위 구역(위에서 본 그대로의 사각형) */
const deckRect = (z: Zone): R => ({ x0: z.min[0], x1: z.max[0], z0: z.min[2], z1: z.max[2], side: (Math.sign(z.min[2] + z.max[2]) || 1) as 1 | -1 });

/** 계단: 디딤판 + 화살표(x0 → x1 쪽으로 오름). 이름은 계단 바깥 위쪽에 */
function stairs(r: R, label: string): Prim[] {
  const out: Prim[] = [rect(r.x0, r.x1, r.z0, r.z1, "fill:deck"), rect(r.x0, r.x1, r.z0, r.z1, "furn")];
  for (let x = r.x0 + 0.24; x < r.x1 - 0.08; x += 0.24) out.push(line([[x, r.z0], [x, r.z1]]));
  const zc = (r.z0 + r.z1) / 2;
  out.push(line([[r.x0 + 0.1, zc], [r.x1 - 0.1, zc]], "arrow"), text((r.x0 + r.x1) / 2, r.z0 - 0.12, label, 0.2, true));
  return out;
}

function hatch(cx: number, cz: number, s = 0.6): Prim[] {
  const h = s / 2;
  return [rect(cx - h, cx + h, cz - h, cz + h, "dash"), line([[cx - h, cz - h], [cx + h, cz + h]], "dash"), line([[cx - h, cz + h], [cx + h, cz - h]], "dash")];
}

/** 화장실: 바깥 벽 쪽 변기 + 문 쪽 세면대 */
function toilet(r: R): Prim[] {
  const outer = r.side > 0 ? r.z1 - 0.3 : r.z0 + 0.3;
  const inner = r.side > 0 ? r.z0 + 0.25 : r.z1 - 0.25;
  return [{ t: "circle", x: r.x0 + 0.35, z: outer, r: 0.18, style: "furn" }, rect(r.x1 - 0.45, r.x1 - 0.05, inner - 0.2, inner + 0.2, "furn")];
}

/** 칸 하나: 바탕색 + 벽 + 이름 */
function zoneBox(r: R, kind: ZoneKind, label: string, labelZ = (r.z0 + r.z1) / 2 + 0.07, minor = false): Prim[] {
  return [rect(r.x0, r.x1, r.z0, r.z1, `fill:${kind}`), rect(r.x0, r.x1, r.z0, r.z1, "wall"), text((r.x0 + r.x1) / 2, labelZ, label, minor ? 0.18 : 0.24, minor)];
}

/** ① 위층 평면 */
function upperPlan(c: Pick<YachtChoice, "upper">): Plan {
  const prims: Prim[] = [...hulls2(), rect(UX0, UX1, -(RZ + 0.15), RZ + 0.15, "wall")];
  // 조타실: 콘솔 · 의자 둘 · 뒤 문(좌현)
  const wh = WHEELHOUSE;
  prims.push(...zoneBox({ x0: wh.x0, x1: wh.x1, z0: -wh.half, z1: wh.half, side: 1 }, "helm", "조타실", 0.12));
  prims.push(rect(wh.x1 - 0.5, wh.x1 - 0.15, -1.3, 1.3, "furn"));
  for (const z of [-0.75, 0.75]) prims.push({ t: "circle", x: wh.x1 - 0.95, z, r: 0.2, style: "furn" });
  // 전망 갑판: 가운데 통로 양쪽에 앞을 보는 벤치(등받이 선)
  for (const x of BENCH_ROWS) {
    for (const s of [1, -1]) {
      const [z0, z1] = s > 0 ? [0.45, RZ - 0.35] : [-(RZ - 0.35), -0.45];
      prims.push(rect(x - 0.225, x + 0.225, z0, z1, "furn"), line([[x - 0.12, z0], [x - 0.12, z1]]));
    }
  }
  prims.push(text(-3.5, 0.1, "전망 갑판", 0.3));
  // 구명뗏목 둘(조타실 뒤 양옆)
  for (const s of [1, -1]) {
    const zc = s * (RZ - 0.45);
    prims.push(rect(-1.3, -0.2, zc - 0.3, zc + 0.3, "furn"), text(-0.75, zc + 0.07, "구명뗏목", 0.18, true));
  }
  // 뒤 갑판에서 올라오는 계단(좌현 뒤)
  prims.push(...stairs(STAIR, "UP 뒤 갑판 → 위층"));
  // 태양광 지붕: 위에 덮인 것이라 점선
  if (c.upper === "covered") prims.push(rect(UX0 + 0.05, wh.x0 + 0.1, -(RZ + 0.15), RZ + 0.15, "dash"), text(UX0 + 0.95, 0.1, "태양광 지붕(점선)", 0.18, true));
  return { id: "upper", ko: "위층 평면", en: "UPPER DECK · 위층 바닥 위 1200 단면", prims };
}

/** ② 주갑판 평면 */
function mainPlan(c: Pick<YachtChoice, "seating" | "boarding" | "charge">): Plan {
  const prims: Prim[] = [...hulls2(), rect(-8.4, 6.7, -BW / 2, BW / 2, "wall")];
  const [cx0, cx1] = CABIN_X;
  // 객실 벽(뒤 가운데는 넓은 유리문) + 유리문 선
  prims.push(line([[cx0, -0.85], [cx0, -HW], [cx1, -HW], [cx1, HW], [cx0, HW], [cx0, 0.85]], "wall"), line([[cx0 - 0.05, -0.85], [cx0 - 0.05, 0.85]], "dash"));
  const zones = layoutZones(c);
  for (const z of zones) {
    if (z.min[1] < 0 || z.kind === "helm") continue; // 선체 안 · 위층은 다른 장에
    const r = deckRect(z);
    if (z.kind === "cabin") prims.push(rect(r.x0, r.x1, r.z0, r.z1, "fill:cabin"), text(-0.4, 0.12, z.label, 0.3));
    else if (z.kind === "seat") prims.push(rect(r.x0, r.x1, r.z0, r.z1, "furn"), line([[r.x0 + 0.1, r.z0], [r.x0 + 0.1, r.z1]]));
    else if (z.kind === "store" && !z.label) prims.push(rect(r.x0, r.x1, r.z0, r.z1, "furn")); // 탁자
    else if (z.kind === "head") prims.push(...zoneBox(r, "head", z.label, (r.z0 + r.z1) / 2 + 0.07, true), ...toilet(r));
    else if (z.kind === "store") prims.push(...zoneBox(r, "store", z.label, (r.z0 + r.z1) / 2 + 0.06, true));
    else if (z.kind === "deck") prims.push(rect(r.x0, r.x1, r.z0, r.z1, "fill:deck"), text((r.x0 + r.x1) / 2, 0.12, z.label, 0.24));
  }
  // 뒤 갑판 → 위층 계단(좌현 뒤)
  prims.push(...stairs(STAIR, "UP 위층"));
  // 승하선: 옆 문(양옆 노란 문 + 눕혀 둔 건널판) / 선미 발판(두 선체 뒤 + 가운데 계단)
  if (c.boarding === "side") {
    for (const s of [1, -1]) {
      const z = railZ(-6.8);
      prims.push(line([[-6.8, s * (z - 0.5)], [-6.8, s * (z + 0.42)]], "arrow"), line([[-7.5, s * z], [-6.1, s * z]], "wall"), text(-5.4, s * (z + 0.25), "승하선문", 0.2, true));
    }
    prims.push(rect(-8.0, -5.8, 2.17, 2.83, "furn"), text(-6.9, 2.57, "건널판", 0.18, true));
  } else {
    const half = OFF + 0.9;
    prims.push(rect(-10.4, -9.1, -half, half, "fill:deck"), rect(-10.4, -9.1, -half, half, "wall"));
    prims.push(...stairs({ x0: -9.13, x1: -8.42, z0: -0.95, z1: 0.95, side: 1 }, "UP"), line([[-11.05, 0.6], [-10.45, 0.6]], "arrow"));
    prims.push(text(-9.75, -half - 0.25, "선미 승하선 발판", 0.22));
  }
  // 충전구: 항만 충전은 뒤 갑판 우현 모서리(부두 케이블), 선박 간 충전은 우현 옆 갑판 가운데(충전선이 옆에 붙음)
  const [px, pz, label] = c.charge === "port" ? [-7.9, BW / 2 - 0.45, "충전구 · 항만 충전"] : [-2.0, OFF + gunwaleHalf(-2.0) - 0.4, "충전구 · 선박 간 충전"];
  prims.push({ t: "circle", x: px, z: pz, r: 0.18, style: "arrow" }, text(px + 1.5, pz + 0.08, label, 0.22));
  // 앞 갑판: 해치 둘 · 계선주
  for (const s of [1, -1]) prims.push(...hatch(5.2, s * 1.6, 0.6), { t: "circle", x: 7.4, z: s * (OFF + gunwaleHalf(7.4) - 0.3), r: 0.1, style: "furn" });
  return { id: "main", ko: "주갑판 평면", en: "MAIN DECK · 객실 바닥 위 1200 단면", prims };
}

/** 선체 칸의 설비 기호 */
function furnish(z: Zone, r: R): Prim[] {
  const cz = (r.z0 + r.z1) / 2;
  switch (z.kind) {
    case "tech":
      if (z.label === "전동기실") return [{ t: "circle", x: r.x0 + 0.55, z: cz, r: 0.28, style: "furn" }, ...hatch(r.x1 - 0.5, cz, 0.5)];
      return [...Array.from({ length: 5 }, (_, i) => rect(r.x0 + 0.2 + i * 0.62, r.x0 + 0.72 + i * 0.62, cz - 0.38, cz + 0.38, "furn")), ...hatch(r.x1 - 0.45, cz, 0.5)];
    case "tank":
      return [rect(r.x0 + 0.2, r.x1 - 0.9, cz - 0.4, cz + 0.4, "furn"), ...hatch(r.x1 - 0.45, cz, 0.5)];
    case "store":
      return [line([[r.x0 + 0.15, r.z0 + 0.1], [r.x1 - 0.9, r.z0 + 0.1]]), line([[r.x0 + 0.15, r.z1 - 0.1], [r.x1 - 0.9, r.z1 - 0.1]]), ...hatch(r.x1 - 0.45, cz, 0.5)];
    case "void":
      return [line([[r.x0 + 0.1, r.z0 + 0.1], [r.x1 - 0.1, r.z1 - 0.1]], "dash"), line([[r.x0 + 0.1, r.z1 - 0.1], [r.x1 - 0.1, r.z0 + 0.1]], "dash")];
    default:
      return [];
  }
}

/** ③ 선체 평면 */
function lowerPlan(c: Pick<YachtChoice, "seating">): Plan {
  const prims: Prim[] = [...hulls2()];
  for (const s of [1, -1] as const) prims.push({ t: "poly", pts: hullOutline(s, true), closed: true, style: "wall" });
  prims.push(rect(-8.4, 6.7, -BW / 2, BW / 2, "dash")); // 위에 있는 브리지덱(점선)
  for (const z of layoutZones(c)) {
    if (z.min[1] >= 0) continue;
    const r = roomRect(z);
    const minor = z.kind === "void" || z.kind === "store" || z.kind === "tank";
    // 이름은 두 선체 사이(터널) 쪽 바깥에, 한 선체의 이름은 같은 줄에
    const labelZ = r.side > 0 ? OFF - 1.3 : -OFF + 1.5;
    prims.push(rect(r.x0, r.x1, r.z0, r.z1, `fill:${z.kind}`), rect(r.x0, r.x1, r.z0, r.z1, "wall"), ...furnish(z, r), text((r.x0 + r.x1) / 2, labelZ, z.label, minor ? 0.2 : 0.26, minor));
  }
  return { id: "lower", ko: "선체 평면 · 기계 공간", en: `LOWER HULLS · 바닥 위 ${Math.round((PLAN_CUT - FLOOR) * 1000)} 단면`, prims };
}

/** 고른 구성 → 배치도 세 장(위층 · 주갑판 · 선체) */
export function yachtPlans(c: YachtChoice): Plan[] {
  return [upperPlan(c), mainPlan(c), lowerPlan(c)];
}

/** 그림 범위(미터): 선미 승하선 발판 ~ 뱃머리, 양 현측 + 여백 */
export const PLAN_BOUNDS = { x0: -11.2, x1: 9.6, z0: -(OFF + 1.9), z1: OFF + 1.9 };

/** 위치 눈금(스테이션 0 선미 ~ 10 선수): 현업 도면처럼 길이 방향 위치를 번호로 말할 때 씀 */
export const STATIONS = Array.from({ length: 11 }, (_, i) => ({ n: i, x: -HALF_L + (HULL.length * i) / 10 }));

