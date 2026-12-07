// 정수력 계산(HYDROSTATICS) — 흘수(물에 잠긴 깊이)마다 배가 밀어내는 물의 양 · 부력 중심 · 수선면적을 구합니다.
// 실제 조선소는 선도가 정해지면 이 표와 곡선을 만들어 복원성 계산의 바탕으로 씁니다. (docs/drawing-research.md)
// 값은 모두 선형 숫자(hulls.json)를 스테이션별 단면 넓이로 적분해 "계산"한 것이라 지어낸 숫자가 없습니다.
// 다만 배 무게(경하중량)를 모르므로 실제로 어느 흘수에 뜰지는 알 수 없습니다 → 설계 흘수(DWL)도 가정입니다.
// 단위: 길이 m, 넓이 m², 용적 m³, 무게 t. 높이는 기준선(BL) 위, 앞뒤 위치는 배 가운데(⊗)에서 선수 쪽이 +.
import { sectionPoints, widthAtLevel, type HullParams } from "./hullForm";

/** 바닷물 밀도(t/m³) — 물리 상수 */
export const SEAWATER = 1.025;

type Pt = [number, number];

/** 한쪽 단면(용골 → 갑판)에서 높이 level(물높이 기준 y) 아래 넓이와 그 넓이 중심 높이. 갑판 위는 선체가 없으므로 갑판까지만. */
export function halfSectionArea(sec: Pt[], level: number) {
  let area = 0;
  let moment = 0;
  for (let j = 0; j < sec.length - 1; j++) {
    const [z0, y0] = sec[j];
    const [z1, y1] = sec[j + 1];
    if (y0 >= level) break;
    if (y1 <= y0) continue;
    const top = Math.min(y1, level);
    const zt = z0 + ((top - y0) / (y1 - y0)) * (z1 - z0);
    const a = ((z0 + zt) / 2) * (top - y0); // 사다리꼴(높이 방향으로 자른 띠)
    area += a;
    moment += a * ((y0 + top) / 2);
  }
  return { area, ybar: area > 0 ? moment / area : 0 };
}

/**
 * 수선 길이(LWL): 물에 닿는 맨 뒤 ~ 맨 앞. 스테이션 사이에서 수선이 끝나므로, 젖은 쪽 두 점의 기울기로 끝을 이어 찾습니다.
 * (젖은 스테이션만 세면 흘수가 조금 바뀔 때 길이가 한 칸씩 뚝뚝 바뀌어 방형 계수 곡선이 톱니처럼 됩니다)
 */
export function waterlineLength(xs: number[], b: number[], eps = 1e-3) {
  const first = b.findIndex((v) => v > eps);
  if (first < 0) return 0;
  let last = b.length - 1;
  while (b[last] <= eps) last--;
  if (last <= first) return 0;
  // 끝 스테이션 바깥으로, 반폭이 0 이 되는 자리까지(한 칸을 넘지 않게)
  const end = (i: number, dir: 1 | -1) => {
    const out = i - dir; // 바깥쪽(마른) 스테이션
    if (out < 0 || out >= xs.length) return xs[i];
    const slope = (b[i + dir] - b[i]) / (xs[i + dir] - xs[i]); // 안쪽으로 갈수록 넓어지는 정도
    if (!(slope * dir > 0)) return xs[i];
    const x = xs[i] - b[i] / slope;
    return dir > 0 ? Math.max(xs[out], x) : Math.min(xs[out], x);
  };
  return end(last, -1) - end(first, 1);
}

/** 사다리꼴 적분 */
function trapz(ys: number[], xs: number[]) {
  let s = 0;
  for (let i = 1; i < xs.length; i++) s += ((ys[i] + ys[i - 1]) / 2) * (xs[i] - xs[i - 1]);
  return s;
}

export type Hydro = {
  draft: number; // 흘수(BL 위 물높이, 배 가운데)
  volume: number; // 배수 용적 ∇
  displacement: number; // 배수량 Δ = ∇ × 바닷물 밀도
  awp: number; // 수선면적
  tpc: number; // 1cm 더 가라앉는 데 드는 무게(t/cm)
  lcb: number; // 부력 중심 앞뒤 위치
  lcf: number; // 수선면 중심 앞뒤 위치
  kb: number; // 부력 중심 높이(BL 위)
  bmt: number; // 가로 메타센터 반지름
  kmt: number; // 가로 메타센터 높이(BL 위) = KB + BMt
  bml: number; // 세로 메타센터 반지름
  mct: number; // 1cm 트림 모멘트(t·m/cm, 근사 GML ≈ BML)
  cb: number; // 방형 계수
  cw: number; // 수선면 계수
};

/**
 * 흘수 하나에서 정수력 값. hulls 가 쌍동선(spacing)이면 두 선체를 합칩니다(가로 관성은 선체 간격까지 넣어 계산).
 * fine = 길이 방향 적분 칸 수
 */
export function hydrostaticsAt(p: HullParams, draft: number, fine = 80): Hydro {
  const L = p.length;
  const y = draft - p.draft; // 물높이 기준 높이로
  const xs: number[] = [];
  const A: number[] = []; // 단면 넓이(한 선체, 양쪽)
  const AY: number[] = []; // 단면 넓이 × 넓이 중심 높이
  const b: number[] = []; // 수선 반폭
  for (let i = 0; i <= fine; i++) {
    const s = i / fine;
    const sec = sectionPoints(p, s);
    const { area, ybar } = halfSectionArea(sec, y);
    xs.push((s - 0.5) * L);
    A.push(2 * area);
    AY.push(2 * area * (ybar + p.draft));
    const top = sec[sec.length - 1];
    b.push(y >= top[1] ? top[0] : (widthAtLevel(sec, y) ?? 0));
  }
  const hulls = p.spacing ? 2 : 1;
  const vol1 = trapz(A, xs);
  const awp1 = 2 * trapz(b, xs);
  const lcb = vol1 > 0 ? trapz(A.map((a, i) => a * xs[i]), xs) / vol1 : 0;
  const lcf = awp1 > 0 ? (2 * trapz(b.map((v, i) => v * xs[i]), xs)) / awp1 : 0;
  const kb = vol1 > 0 ? trapz(AY, xs) / vol1 : 0;
  // 가로 관성: 한 선체 (2/3)∫b³dx, 쌍동선은 평행축 정리로 선체 간격² × 넓이를 더함
  const it1 = (2 / 3) * trapz(b.map((v) => v ** 3), xs);
  const it = p.spacing ? 2 * (it1 + awp1 * p.spacing ** 2) : it1;
  const il1 = 2 * trapz(b.map((v, i) => v * xs[i] ** 2), xs) - awp1 * lcf ** 2;
  const volume = vol1 * hulls;
  const awp = awp1 * hulls;
  const displacement = volume * SEAWATER;
  const bmt = volume > 0 ? it / volume : 0;
  const bml = volume > 0 ? (il1 * hulls) / volume : 0;
  // 계수는 한 선체 기준(물에 잠긴 길이 · 폭)
  const lwl = waterlineLength(xs, b);
  const bwl = 2 * Math.max(...b);
  return {
    draft,
    volume,
    displacement,
    awp,
    tpc: (awp * SEAWATER) / 100,
    lcb,
    lcf,
    kb,
    bmt,
    kmt: kb + bmt,
    bml,
    mct: L > 0 ? (displacement * bml) / (100 * L) : 0,
    cb: lwl * bwl * draft > 0 ? vol1 / (lwl * bwl * draft) : 0,
    cw: lwl * bwl > 0 ? awp1 / (lwl * bwl) : 0,
  };
}

/** 정수력 표: 설계 흘수의 40% ~ 140%(갑판 아래까지) 를 20% 간격으로. 100% 가 설계 수선(DWL) */
export function hydrostaticTable(p: HullParams) {
  const depth = p.draft + p.freeboard;
  const rows: (Hydro & { dwl: boolean })[] = [];
  for (let k = 2; k <= 7; k++) {
    const t = (p.draft * k) / 5;
    if (t >= depth * 0.95) break;
    rows.push({ ...hydrostaticsAt(p, t), dwl: k === 5 });
  }
  return rows;
}

/** 곡선용 촘촘한 값: 설계 흘수의 20% 부터 5% 간격(갑판 아래까지). 아주 얕은 흘수는 메타센터가 비현실적으로 커져 뺍니다 */
export function hydrostaticCurve(p: HullParams) {
  const depth = p.draft + p.freeboard;
  const out: Hydro[] = [];
  for (let k = 4; k <= 28; k++) {
    const t = (p.draft * k) / 20;
    if (t >= depth * 0.95) break;
    out.push(hydrostaticsAt(p, t, 48));
  }
  return out;
}

/** 곡선으로 그릴 항목(실제 정수력 곡선도처럼 항목마다 눈금이 따로) */
export const CURVES = [
  { key: "displacement", ko: "배수량 Δ", unit: "t" },
  { key: "awp", ko: "수선면적 Awp", unit: "m²" },
  { key: "tpc", ko: "매 cm 배수톤 TPC", unit: "t/cm" },
  { key: "kb", ko: "부심 높이 KB", unit: "m" },
  { key: "kmt", ko: "횡메타센터 높이 KMt", unit: "m" },
  { key: "lcb", ko: "부심 앞뒤 위치 LCB", unit: "m" },
  { key: "lcf", ko: "부면심 앞뒤 위치 LCF", unit: "m" },
  { key: "cb", ko: "방형 계수 Cb", unit: "" },
] as const satisfies readonly { key: keyof Hydro; ko: string; unit: string }[];
