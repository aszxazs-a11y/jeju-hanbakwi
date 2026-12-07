// 복원성 계산(STABILITY) — 배를 기울였을 때 다시 세우려는 팔 길이(복원정 GZ)를 구합니다.
// 정수력 값(KMt)만으로는 "서 있을 때"의 안정만 알 수 있습니다. 실제 설계는 배를 0° ~ 60° 로 기울여 가며
// 물에 잠긴 모양을 다시 계산해 GZ 곡선을 그리고, 그 곡선으로 복원성 기준(IS Code 등)을 따집니다.
//
// 여기서도 같은 방법으로 "계산"합니다: 기울인 수선으로 단면을 잘라(다각형 자르기) 잠긴 부피가 같아지는 물높이를 찾고,
// 그때의 부력 중심에서 GZ 를 구합니다. 다만 무게 중심 높이(KG)는 배 무게 배치를 알아야 하는 값이라 **가정**입니다
// (KG = 깊이 × KG_RATIO). 그래서 이 곡선은 "이 선형이 이 KG 라면" 의 참고 값이지 판정이 아닙니다.
// 가정: 갑판까지 물이 새지 않는 선체, 트림 없음, 갑판 위 구조 · 쌍동선의 가로 갑판 부력은 넣지 않음.
// 좌표: 단면은 [z(가로), y(물높이 0 기준 높이)]. 기울기는 +z 쪽이 가라앉는 방향.
import { sectionPoints, type HullParams } from "./hullForm";
import { hydrostaticsAt } from "./hydrostatics";

type Pt = [number, number];

/** 무게 중심 높이 가정: 기준선(BL) 위로 깊이의 이 비율. 소형선은 보통 깊이의 0.6 ~ 0.8 쯤이라 가운데 값을 씁니다 */
export const KG_RATIO = 0.7;
/** 계산하는 기울기(도) */
export const HEEL_ANGLES = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60];

/** 다각형 넓이 · 중심(신발끈 공식). 점은 어느 방향으로 돌아도 됨 */
export function polygonCentroid(poly: Pt[]) {
  let a = 0;
  let cz = 0;
  let cy = 0;
  for (let i = 0; i < poly.length; i++) {
    const [z0, y0] = poly[i];
    const [z1, y1] = poly[(i + 1) % poly.length];
    const cross = z0 * y1 - z1 * y0;
    a += cross;
    cz += (z0 + z1) * cross;
    cy += (y0 + y1) * cross;
  }
  if (Math.abs(a) < 1e-12) return { area: 0, z: 0, y: 0 };
  return { area: Math.abs(a) / 2, z: cz / (3 * a), y: cy / (3 * a) };
}

/** 다각형에서 기울인 수선 아래(y ≤ c + z·tan) 부분만 남깁니다(서덜랜드–호지먼 자르기) */
export function clipBelow(poly: Pt[], c: number, tan: number): Pt[] {
  const inside = (p: Pt) => p[1] - p[0] * tan <= c + 1e-12;
  const cut = (a: Pt, b: Pt): Pt => {
    const fa = a[1] - a[0] * tan - c;
    const fb = b[1] - b[0] * tan - c;
    const t = fa / (fa - fb);
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  };
  const out: Pt[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const ia = inside(a);
    const ib = inside(b);
    if (ia) out.push(a);
    if (ia !== ib) out.push(cut(a, b));
  }
  return out;
}

/** 한 선체의 닫힌 단면(좌현 갑판 끝 → 용골 → 우현 갑판 끝, 위는 갑판으로 닫음). dz = 쌍동선 선체 중심 위치 */
function closedSection(half: Pt[], dz: number): Pt[] {
  const right = half.map(([z, y]) => [z + dz, y] as Pt);
  const left = half
    .slice(1)
    .reverse()
    .map(([z, y]) => [-z + dz, y] as Pt);
  return [...left, ...right];
}

/** 기울기(tan) · 물높이(c)에서 잠긴 부피와 부력 중심(z, y). 스테이션을 사다리꼴로 적분 */
function submerged(sections: Pt[][][], xs: number[], c: number, tan: number) {
  const a: number[] = [];
  const mz: number[] = [];
  const my: number[] = [];
  for (const hulls of sections) {
    let area = 0;
    let z = 0;
    let y = 0;
    for (const poly of hulls) {
      const g = polygonCentroid(clipBelow(poly, c, tan));
      area += g.area;
      z += g.area * g.z;
      y += g.area * g.y;
    }
    a.push(area);
    mz.push(z);
    my.push(y);
  }
  const trapz = (v: number[]) => {
    let s = 0;
    for (let i = 1; i < xs.length; i++) s += ((v[i] + v[i - 1]) / 2) * (xs[i] - xs[i - 1]);
    return s;
  };
  const volume = trapz(a);
  return { volume, z: volume > 0 ? trapz(mz) / volume : 0, y: volume > 0 ? trapz(my) / volume : 0 };
}

export type Stability = {
  kg: number; // 무게 중심 높이(BL 위, 가정)
  gm: number; // 초기 메타센터 높이 GM0 = KMt − KG
  displacementVolume: number; // 설계 흘수의 배수 용적(기울여도 이 부피를 지킴)
  curve: { deg: number; gz: number }[]; // 복원정 곡선
  maxGz: number;
  maxDeg: number; // GZ 가 가장 큰 기울기
  area30: number; // 0 ~ 30° 곡선 아래 넓이(m·rad) — 버티는 힘의 크기
  deckDeg: number | null; // 갑판 끝이 물에 닿는 기울기(없으면 null)
};

/** 설계 흘수 · 가정 KG 에서 복원정 곡선. fine = 길이 방향 적분 칸 수 */
export function stability(p: HullParams, kgRatio = KG_RATIO, fine = 40): Stability {
  const depth = p.draft + p.freeboard;
  const kg = depth * kgRatio;
  const yG = kg - p.draft; // 물높이 기준 높이로
  const offsets = p.spacing ? [-p.spacing, p.spacing] : [0];
  const xs: number[] = [];
  const sections: Pt[][][] = [];
  let deckEdge = { z: 0, y: Infinity }; // 가장 낮은 갑판 끝(가라앉는 쪽 바깥 선체)
  for (let i = 0; i <= fine; i++) {
    const s = i / fine;
    const half = sectionPoints(p, s);
    xs.push((s - 0.5) * p.length);
    sections.push(offsets.map((dz) => closedSection(half, dz)));
    const top = half[half.length - 1];
    if (i > fine * 0.2 && i < fine * 0.8 && top[1] < deckEdge.y) deckEdge = { z: top[0] + (p.spacing ?? 0), y: top[1] };
  }
  const target = submerged(sections, xs, 0, 0).volume;
  const curve = HEEL_ANGLES.map((deg) => {
    const th = (deg * Math.PI) / 180;
    const tan = Math.tan(th);
    // 부피가 같아지는 물높이 c 찾기(이분법). 기울일수록 가운데 물높이는 내려갑니다
    let lo = -depth - (p.spacing ?? 0) * tan - 2;
    let hi = depth + 2;
    for (let n = 0; n < 40; n++) {
      const mid = (lo + hi) / 2;
      if (submerged(sections, xs, mid, tan).volume < target) lo = mid;
      else hi = mid;
    }
    const b = submerged(sections, xs, (lo + hi) / 2, tan);
    return { deg, gz: b.z * Math.cos(th) + (b.y - yG) * Math.sin(th), c: (lo + hi) / 2 };
  });
  // 갑판 끝이 수선에 닿는 기울기: 그 점이 수선 아래로 들어가는 첫 구간에서 보간
  let deckDeg: number | null = null;
  for (let i = 1; i < curve.length; i++) {
    const f = (k: number) => deckEdge.y - (curve[k].c + deckEdge.z * Math.tan((curve[k].deg * Math.PI) / 180));
    if (f(i - 1) > 0 && f(i) <= 0) {
      deckDeg = curve[i - 1].deg + ((curve[i].deg - curve[i - 1].deg) * f(i - 1)) / (f(i - 1) - f(i));
      break;
    }
  }
  const best = curve.reduce((m, r) => (r.gz > m.gz ? r : m), curve[0]);
  let area30 = 0;
  for (let i = 1; i < curve.length && curve[i].deg <= 30; i++) area30 += ((curve[i].gz + curve[i - 1].gz) / 2) * (((curve[i].deg - curve[i - 1].deg) * Math.PI) / 180);
  return {
    kg,
    gm: hydrostaticsAt(p, p.draft).kmt - kg,
    displacementVolume: target,
    curve: curve.map(({ deg, gz }) => ({ deg, gz })),
    maxGz: best.gz,
    maxDeg: best.deg,
    area30,
    deckDeg,
  };
}
