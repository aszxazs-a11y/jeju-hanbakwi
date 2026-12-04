// 프라이빗 요트 배치도(GA, General Arrangement) 계산 — 현업 판매 · 상담 자료처럼 층별 2D 평면 두 장을 만듭니다.
//   ① 주갑판 평면(살롱 · 실내 조타석 · 주방 · 콕핏 · 앞 갑판 · 선미)  ② 선체 평면(하부 갑판: 객실 · 욕실 · 계단 · 기관실)
// - 방 배치는 lib/yachtLayout 의 구역을 그대로 쓰고, 선체 윤곽은 hulls.json 선형에서 잽니다(3D · 도면이 항상 같음).
// - 가구는 현업 GA 관례 기호로 그립니다: 침대(베개), 변기 · 샤워(X) · 세면대, 계단(디딤판 + 오름 화살표), 조리대(화구), 해치(점선 X).
// - 그림 좌표는 미터. 위에서 내려다보고 뱃머리가 오른쪽 → 우현(+z)이 아래쪽. 화면은 SVG 의 x = 길이, y = z 로 그대로 씁니다.
// 학습용 개념 도면이며 실제 설계가 아닙니다.
import hulls from "./hulls.json";
import { sAt, sectionPoints, type HullParams } from "./hullForm";
import type { YachtChoice } from "./yacht";
import { FLOOR, innerHalfWidthAt, layoutZones, OFF, SALON_HALF, type Zone, type ZoneKind } from "./yachtLayout";

const HULL = hulls.solar_catamaran as HullParams;
const HALF_L = HULL.length / 2;
/** 블렌더 모형과 같은 식: 브리지덱 폭 · 살롱 벽 반폭 */
const BW = 2 * (OFF + 0.55);
const HW = (BW - 0.1) / 2;
/** 선체 방 평면을 자르는 높이: 침대 윗면쯤(바닥 + 0.5). 실제 GA 도 사람 허리 아래에서 자른 단면 */
export const PLAN_CUT = FLOOR + 0.5;

export type Pt = [number, number]; // [x, z]
export type Prim =
  | { t: "poly"; pts: Pt[]; closed?: boolean; style: Style }
  | { t: "circle"; x: number; z: number; r: number; style: Style }
  | { t: "text"; x: number; z: number; text: string; size?: number; minor?: boolean };
/** hull 선체 윤곽 · wall 벽 · furn 가구 · dash 위에 있는 것(점선) · arrow 화살표 · fill:종류 = 방 바탕색 */
export type Style = "hull" | "wall" | "furn" | "dash" | "arrow" | `fill:${ZoneKind}`;

export type Plan = { id: "main" | "lower"; ko: string; en: string; prims: Prim[] };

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

/** 선체 하나의 윤곽선(위에서 본 모양). inner: 침대 높이 단면의 안쪽 선 */
function hullOutline(side: 1 | -1, inner: boolean): Pt[] {
  const xs: number[] = [];
  for (let x = -HALF_L; x <= HALF_L + 1e-9; x += 0.25) xs.push(x);
  const half = (x: number) => (inner ? innerHalfWidthAt(x, PLAN_CUT) : gunwaleHalf(x));
  const top = xs.map((x): Pt => [x, side * OFF - half(x)]);
  const bottom = xs.map((x): Pt => [x, side * OFF + half(x)]).reverse();
  return [...top, ...bottom].filter((p) => Number.isFinite(p[1]));
}

/** 선체 방을 평면 자르는 높이에서 본 사각형: 두 끝에서 잰 선체 안 폭 중 좁은 쪽 */
export function roomRect(z: Zone) {
  const zc = (z.min[2] + z.max[2]) / 2;
  const w = Math.min(innerHalfWidthAt(z.min[0] + 0.05, PLAN_CUT), innerHalfWidthAt(z.max[0] - 0.05, PLAN_CUT));
  return { x0: z.min[0], x1: z.max[0], z0: zc - w, z1: zc + w, side: Math.sign(zc) as 1 | -1 };
}

type R = { x0: number; x1: number; z0: number; z1: number; side: 1 | -1 };

/** 침대: 길이 2.0 을 선체 길이 방향으로, 바깥쪽 벽에 붙이고 안쪽에 통로(0.55 이상). 폭이 모자라면 싱글 */
export function bedFor(r: R, wide = 1.6) {
  const room = r.z1 - r.z0;
  const bw = Math.min(wide, room - 0.55) >= 1.2 ? Math.min(wide, room - 0.55) : Math.min(0.9, room - 0.4);
  const len = Math.min(2.0, r.x1 - r.x0 - 0.2);
  const cx = (r.x0 + r.x1) / 2;
  const [z0, z1] = r.side > 0 ? [r.z1 - 0.05 - bw, r.z1 - 0.05] : [r.z0 + 0.05, r.z0 + 0.05 + bw];
  return { x0: cx - len / 2, x1: cx + len / 2, z0, z1, double: bw >= 1.2 };
}

function bed(r: R, wide?: number): Prim[] {
  const b = bedFor(r, wide);
  const out = [rect(b.x0, b.x1, b.z0, b.z1, "furn"), line([[b.x1 - 0.55, b.z0], [b.x1 - 0.55, b.z1]])]; // 접힌 이불 선
  const n = b.double ? 2 : 1;
  for (let i = 0; i < n; i++) {
    const pz0 = b.z0 + 0.08 + ((b.z1 - b.z0 - 0.16) * i) / n;
    out.push(rect(b.x1 - 0.42, b.x1 - 0.08, pz0, pz0 + (b.z1 - b.z0 - 0.16) / n - 0.06, "furn")); // 베개(머리는 뱃머리 쪽)
  }
  return out;
}

/** 욕실: 바깥쪽 샤워(X) · 안쪽 변기 · 세면대 */
function head(r: R, big = false): Prim[] {
  const len = r.x1 - r.x0;
  const sh = Math.min(0.85, len - 0.1, (r.z1 - r.z0) * 0.5);
  const [sz0, sz1] = r.side > 0 ? [r.z1 - 0.05 - sh, r.z1 - 0.05] : [r.z0 + 0.05, r.z0 + 0.05 + sh];
  const sx0 = big ? r.x1 - 0.05 - sh : r.x0 + 0.05;
  const out: Prim[] = [rect(sx0, sx0 + sh, sz0, sz1, "furn"), line([[sx0, sz0], [sx0 + sh, sz1]]), line([[sx0, sz1], [sx0 + sh, sz0]])];
  const inner = r.side > 0 ? r.z0 + 0.3 : r.z1 - 0.3;
  out.push({ t: "circle", x: r.x0 + 0.3, z: inner, r: 0.18, style: "furn" }); // 변기
  const sinks = big ? 2 : 1;
  for (let i = 0; i < sinks; i++) out.push(rect(r.x1 - 0.45 - i * 0.55, r.x1 - 0.05 - i * 0.55, inner - 0.2, inner + 0.2, "furn")); // 세면대
  return out;
}

/** 계단: 디딤판 + 오름 화살표(살롱 쪽으로) */
function stairs(r: R, label = "UP"): Prim[] {
  const out: Prim[] = [rect(r.x0 + 0.05, r.x1 - 0.05, r.z0 + 0.15, r.z1 - 0.15, "furn")];
  for (let x = r.x0 + 0.22; x < r.x1 - 0.08; x += 0.17) out.push(line([[x, r.z0 + 0.15], [x, r.z1 - 0.15]]));
  const zc = (r.z0 + r.z1) / 2;
  out.push(line([[r.x0 + 0.12, zc], [r.x1 - 0.12, zc]], "arrow"), text(r.x1 + 0.1, zc - 0.25, label, 0.2, true));
  return out;
}

/** 조리대: 바깥쪽 벽을 따라 ㄱ자 + 화구 4 · 개수대 */
function galley(r: R): Prim[] {
  const d = 0.6;
  const [cz0, cz1] = r.side > 0 ? [r.z1 - d, r.z1] : [r.z0, r.z0 + d];
  const out: Prim[] = [rect(r.x0 + 0.1, r.x1 - 0.1, cz0, cz1, "furn"), rect(r.x0 + 0.1, r.x0 + 0.1 + d, r.z0 + 0.05, r.z1 - 0.05, "furn")];
  const hz = (cz0 + cz1) / 2;
  for (const [dx, dz] of [
    [0, -0.12],
    [0, 0.12],
    [0.25, -0.12],
    [0.25, 0.12],
  ])
    out.push({ t: "circle", x: r.x1 - 0.7 + dx, z: hz + dz, r: 0.08, style: "furn" });
  out.push(rect(r.x0 + 0.5, r.x0 + 0.95, hz - 0.18, hz + 0.18, "furn")); // 개수대
  return out;
}

function hatch(cx: number, cz: number, s = 0.6): Prim[] {
  const h = s / 2;
  return [rect(cx - h, cx + h, cz - h, cz + h, "dash"), line([[cx - h, cz - h], [cx + h, cz + h]], "dash"), line([[cx - h, cz + h], [cx + h, cz - h]], "dash")];
}

/** 선체 방 한 칸의 가구 기호 */
function furnish(z: Zone): Prim[] {
  const r = roomRect(z);
  const cx = (r.x0 + r.x1) / 2;
  const cz = (r.z0 + r.z1) / 2;
  switch (z.kind) {
    case "owner":
      return bed(r, 1.8);
    case "guest":
      return bed(r);
    case "head":
      return head(r, z.label === "오너 욕실");
    case "stairs":
      return stairs(r);
    case "office": {
      // 바깥쪽 책상 + 의자, 안쪽 옷장(대각선 표시)
      const [dz0, dz1] = r.side > 0 ? [r.z1 - 0.55, r.z1 - 0.05] : [r.z0 + 0.05, r.z0 + 0.55];
      const [wz0, wz1] = r.side > 0 ? [r.z0 + 0.05, r.z0 + 0.6] : [r.z1 - 0.6, r.z1 - 0.05];
      return [
        rect(r.x0 + 0.15, r.x0 + 1.05, dz0, dz1, "furn"),
        { t: "circle", x: r.x0 + 0.6, z: r.side > 0 ? dz0 - 0.3 : dz1 + 0.3, r: 0.2, style: "furn" },
        rect(r.x1 - 0.9, r.x1 - 0.1, wz0, wz1, "furn"),
        line([[r.x1 - 0.9, wz0], [r.x1 - 0.1, wz1]]),
      ];
    }
    case "galley":
      return galley(r);
    case "crew": {
      // 좁은 침상 + 작은 변기, 갑판 해치로 따로 드나듦
      const len = Math.min(1.9, r.x1 - r.x0 - 0.3);
      return [rect(r.x0 + 0.1, r.x0 + 0.1 + len, cz - 0.35, cz + 0.35, "furn"), ...hatch(cx, cz, 0.5)];
    }
    case "store":
      return [line([[r.x0 + 0.1, r.z0 + 0.1], [r.x1 - 0.1, r.z1 - 0.1]], "dash"), line([[r.x0 + 0.1, r.z1 - 0.1], [r.x1 - 0.1, r.z0 + 0.1]], "dash")];
    case "tech": {
      const out: Prim[] = [{ t: "circle", x: r.x0 + 0.45, z: cz, r: 0.28, style: "furn" }]; // 전기 모터
      for (let i = 0; i < 3; i++) out.push(rect(r.x0 + 1.0 + i * 0.62, r.x0 + 1.55 + i * 0.62, cz - 0.38, cz + 0.38, "furn")); // 배터리
      return [...out, ...hatch(r.x1 - 0.5, cz, 0.6)];
    }
    case "generator":
      return [rect(r.x0 + 0.2, r.x1 - 0.2, cz - 0.4, cz + 0.4, "furn")]; // 이름은 칸 안에(옆 기관실 이름과 겹치지 않게)
    default:
      return [];
  }
}

/** 방 칸: 바탕색 + 벽 + 가구 + 이름 */
function roomPrims(z: Zone): Prim[] {
  const r = roomRect(z);
  const minor = z.kind === "head" || z.kind === "stairs" || z.kind === "store";
  const cx = (r.x0 + r.x1) / 2;
  // 이름은 두 선체 사이(터널) 쪽 바깥에. 짧은 칸이 이웃 큰 방 이름과 겹치지 않게 뱃머리 칸은 한 줄 더 띄우고, 발전기는 칸 안에
  const away = z.kind === "crew" || (z.kind === "store" && r.x0 > 4) ? 0.32 : 0;
  // 한 선체의 이름은 같은 줄(선체 가운데선에서 일정 거리)에: 뱃머리 쪽 방은 좁아 칸 끝에 맞추면 이웃 이름과 같은 줄에서 겹침
  const labelZ = z.kind === "generator" ? (r.z0 + r.z1) / 2 + 0.08 : r.side > 0 ? OFF - 1.3 - away : -OFF + 1.5 + away;
  return [rect(r.x0, r.x1, r.z0, r.z1, `fill:${z.kind}`), rect(r.x0, r.x1, r.z0, r.z1, "wall"), ...furnish(z), text(cx, labelZ, z.label, minor || z.kind === "generator" ? 0.2 : 0.26, minor)];
}

/** 선체 평면(하부 갑판) */
function lowerPlan(c: Pick<YachtChoice, "cabins" | "galley" | "energy">): Plan {
  const prims: Prim[] = [];
  for (const s of [1, -1] as const) {
    prims.push({ t: "poly", pts: hullOutline(s, false), closed: true, style: "hull" }); // 갑판 가장자리
    prims.push({ t: "poly", pts: hullOutline(s, true), closed: true, style: "wall" }); // 자르는 높이의 선체 안쪽
  }
  prims.push(rect(-8.4, 6.7, -BW / 2, BW / 2, "dash")); // 위에 있는 브리지덱(점선)
  for (const z of layoutZones(c)) if (z.min[1] < 0) prims.push(...roomPrims(z));
  return { id: "lower", ko: "선체 평면 · 하부 갑판", en: `LOWER DECK · 바닥 위 ${Math.round((PLAN_CUT - FLOOR) * 1000)} 단면`, prims };
}

/** 주갑판 평면 */
function mainPlan(c: Pick<YachtChoice, "galley" | "stern">): Plan {
  const prims: Prim[] = [];
  for (const s of [1, -1] as const) prims.push({ t: "poly", pts: hullOutline(s, false), closed: true, style: "hull" });
  prims.push(rect(-8.4, 6.7, -BW / 2, BW / 2, "wall")); // 브리지덱
  const hx0 = -4.8;
  const hx1 = 2.9;
  // 살롱 벽(뒤 가운데는 미닫이 유리문 자리)
  prims.push(
    line([[hx0, -1.3], [hx0, -HW], [hx1, -HW], [hx1, HW], [hx0, HW], [hx0, 1.3]], "wall"),
    line([[hx0 - 0.05, -1.3], [hx0 - 0.05, 0.1]], "furn"),
    text((hx0 + hx1) / 2 - 1.2, 0.15, "살롱", 0.34),
  );
  const sz = SALON_HALF;
  // 좌현 L자 소파 · 탁자, 가운데 식탁 · 의자
  prims.push(rect(-4.5, -1.8, -sz, -sz + 0.6, "furn"), rect(-4.5, -3.9, -sz + 0.6, -sz + 1.6, "furn"), rect(-3.4, -2.4, -sz + 1.0, -sz + 1.6, "furn"));
  prims.push(rect(-0.9, 0.5, -1.6, -0.7, "furn"));
  for (const x of [-0.6, 0.2]) for (const zz of [-1.85, -0.45]) prims.push({ t: "circle", x, z: zz, r: 0.2, style: "furn" });
  // 실내 조타석(우현 앞): 콘솔 · 타륜 · 의자
  prims.push(rect(1.9, 2.3, sz - 1.3, sz - 0.1, "furn"), { t: "circle", x: 1.6, z: sz - 0.7, r: 0.2, style: "furn" }, rect(1.0, 1.4, sz - 0.95, sz - 0.45, "furn"), text(1.65, sz - 1.45, "실내 조타석", 0.22));
  // 주방 위면 살롱 뒤 우현 조리대
  if (c.galley === "up") {
    prims.push(...galley({ x0: -3.0, x1: -0.6, z0: sz - 1.1, z1: sz, side: 1 }), text(-1.8, sz - 1.25, "살롱 주방", 0.22));
  }
  // 선체로 내려가는 계단(살롱 양옆, 선체 계단과 같은 자리)
  for (const s of [1, -1] as const) {
    const r = { x0: 0.0, x1: 1.0, z0: s * OFF - 0.4, z1: s * OFF + 0.4, side: s };
    prims.push(rect(r.x0, r.x1, r.z0, r.z1, "fill:stairs"), ...stairs(r, "DN"));
  }
  // 콕핏: 선미 소파 · 탁자, 플라이브리지 계단(좌현)
  prims.push(rect(-8.3, -7.7, -2.0, 2.0, "furn"), rect(-7.5, -6.5, -0.9, 0.9, "furn"), text(-6.9, 1.45, "콕핏", 0.3));
  const fz = -(HW - 0.9);
  prims.push(...stairs({ x0: -7.5, x1: -6.4, z0: fz - 0.6, z1: fz + 0.6, side: -1 }, "UP 플라이브리지"));
  // 앞 갑판 선베드 둘
  for (const s of [1, -1]) prims.push(rect(3.6, 6.0, s > 0 ? 0.2 : -2.4, s > 0 ? 2.4 : -0.2, "furn"));
  prims.push(text(4.8, 0.12, "앞 갑판 선베드", 0.24));
  // 선미: 고정 수영 발판 + 가운데 텐더 자리 / 유압 승강 플랫폼(두 선체 뒤를 잇는 발판 + 텐더)
  if (c.stern === "platform") {
    prims.push(rect(-10.5, -9.0, -(OFF + 0.9), OFF + 0.9, "fill:salon"), rect(-10.5, -9.0, -(OFF + 0.9), OFF + 0.9, "wall"));
    prims.push(rect(-10.3, -9.1, -1.0, 1.0, "furn"), text(-9.75, 1.45, "유압 승강 플랫폼 · 텐더", 0.22));
  } else {
    for (const s of [1, -1]) prims.push(rect(-9.75, -8.95, s * OFF - 0.9, s * OFF + 0.9, "furn"));
    prims.push(rect(-9.5, -8.2, -(OFF - 1.4), OFF - 1.4, "dash"), text(-8.85, 0.1, "텐더", 0.2, true));
  }
  return { id: "main", ko: "주갑판 평면", en: "MAIN DECK · 살롱 바닥 위 1200 단면", prims };
}

/** 고른 배치 → 배치도 두 장(주갑판 · 선체) */
export function yachtPlans(c: Pick<YachtChoice, "cabins" | "galley" | "energy" | "stern">): Plan[] {
  return [mainPlan(c), lowerPlan(c)];
}

/** 그림 범위(미터): 선미 플랫폼 ~ 뱃머리, 양 현측 + 여백 */
export const PLAN_BOUNDS = { x0: -11.2, x1: 9.6, z0: -(OFF + 1.9), z1: OFF + 1.9 };

/** 위치 눈금(스테이션 0 선미 ~ 10 선수): 현업 도면처럼 길이 방향 위치를 번호로 말할 때 씀 */
export const STATIONS = Array.from({ length: 11 }, (_, i) => ({ n: i, x: -HALF_L + (HULL.length * i) / 10 }));
