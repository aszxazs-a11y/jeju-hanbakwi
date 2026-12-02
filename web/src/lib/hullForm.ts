// 선체 곡면 생성기 — 조선 설계에서 쓰는 방식처럼 "단면(스테이션)"을 길이 방향으로 이어 선체를 만듭니다.
// 같은 숫자(HullParams)에서 3D 곡면과 도면용 선(단면선 · 수선)이 함께 나오므로, 모형과 도면이 항상 일치합니다.
// 좌표: x = 길이(+x 뱃머리), y = 위(물 높이 0), z = 폭. 단위 미터. (학습용 개념 선형 · 실제 설계 아님)
import * as THREE from "three";

export type HullParams = {
  length: number;
  beam: number; // 최대 폭
  freeboard: number; // 배 가운데에서 물 위 갑판 높이
  draft: number; // 배 가운데에서 물 아래 깊이
  sheer?: number; // 뱃머리 쪽 갑판이 올라가는 비율 (0.25 = 25% 높아짐)
  deadrise?: number; // 바닥 V 자 기울기 (폭 1m 갈 때 올라가는 높이)
  transom?: number; // 선미(뒤 판) 폭 비율
  entry?: number; // 뱃머리가 좁아지기 시작하는 위치 (0 선미 ~ 1 선수)
  flare?: number; // 갑판 쪽이 바깥으로 벌어지는 비율
  bow?: "pointed" | "round"; // 뾰족한 뱃머리 / 둥근 부력통
  plan?: "round"; // 위에서 본 모양이 원(해상 부유 쉼터). 길이 = 폭 = 지름
  spacing?: number; // 쌍동선: 중심선(CL)에서 한쪽 선체 중심까지 거리. 없으면 단동선
};

const STATIONS = 48;
const smooth = (t: number) => {
  const u = Math.min(1, Math.max(0, t));
  return u * u * (3 - 2 * u);
};

function full(p: HullParams) {
  return {
    sheer: 0.2,
    deadrise: 0.35,
    transom: 0.85,
    entry: 0.55,
    flare: 0.04,
    bow: "pointed" as const,
    ...p,
  };
}

/** s(0 선미 ~ 1 선수) 위치의 반폭(가운데에서 옆면까지) */
export function halfBreadth(p: HullParams, s: number) {
  const q = full(p);
  const hb = q.beam / 2;
  if (q.plan === "round") return Math.max(hb * Math.sqrt(Math.max(0, 1 - (2 * s - 1) ** 2)), q.beam * 0.004);
  let k = 1;
  if (s < 0.12) k = q.transom + (1 - q.transom) * smooth(s / 0.12);
  if (s > q.entry) {
    const u = Math.min(1, (s - q.entry) / (1 - q.entry));
    k = q.bow === "round" ? Math.sqrt(Math.max(0, 1 - u * u)) : 1 - u ** 1.7;
  }
  return Math.max(hb * k, q.beam * 0.004); // 완전히 0 이면 면이 찌그러져 빛 계산이 깨집니다
}

/** s 위치의 용골(배 바닥 가운데) 높이. 뱃머리 쪽은 물 위로 올라갑니다. */
export function keelY(p: HullParams, s: number) {
  const q = full(p);
  const rise = q.bow === "round" || q.plan === "round" ? 0 : smooth((s - 0.72) / 0.28) * 0.85;
  return -q.draft * (1 - rise);
}

/** s 위치의 갑판 가장자리 높이 */
export function deckY(p: HullParams, s: number) {
  const q = full(p);
  return q.freeboard * (1 + q.sheer * s ** 2.5);
}

/** 길이 방향 x(미터)를 s(0~1)로 */
export const sAt = (p: HullParams, x: number) => x / p.length + 0.5;
/** 갑판 높이를 x 위치로 묻기 (부품을 갑판 위에 올릴 때) */
export const deckAt = (p: HullParams, x: number) => deckY(p, sAt(p, x));

/** 한쪽(우현) 단면 점들: 용골 가운데 → 바닥 → 둥근 모서리 → 옆면 → 갑판 가장자리. [z, y] */
export function sectionPoints(p: HullParams, s: number): [number, number][] {
  const q = full(p);
  const hb = halfBreadth(p, s);
  const k = keelY(p, s);
  const d = deckY(p, s);
  const chineZ = hb * 0.96;
  const chineY = Math.min(k + q.deadrise * chineZ, k + (d - k) * 0.55);
  const pts: [number, number][] = [];
  // 바닥(V 자)
  const a: [number, number] = [chineZ * 0.78, k + (chineY - k) * 0.78];
  for (let i = 0; i <= 4; i++) {
    const t = i / 4;
    pts.push([a[0] * t, k + (a[1] - k) * t]);
  }
  // 둥근 모서리(2차 베지어)
  const b: [number, number] = [hb, chineY + (d - chineY) * 0.22];
  for (let i = 1; i <= 5; i++) {
    const t = i / 5;
    const u = 1 - t;
    pts.push([u * u * a[0] + 2 * u * t * chineZ + t * t * b[0], u * u * a[1] + 2 * u * t * chineY + t * t * b[1]]);
  }
  // 옆면: 위로 갈수록 살짝 벌어짐
  for (let i = 1; i <= 4; i++) {
    const t = i / 4;
    pts.push([hb * (1 + q.flare * t), b[1] + (d - b[1]) * t]);
  }
  return pts;
}

/** 선체 곡면(옆 · 바닥 · 선미 판)과 갑판 모양을 만듭니다. */
export function hullGeometry(p: HullParams) {
  const n = STATIONS;
  const sections = Array.from({ length: n + 1 }, (_, i) => sectionPoints(p, i / n));
  const m = sections[0].length;
  const xs = Array.from({ length: n + 1 }, (_, i) => (i / n - 0.5) * p.length);

  const pos: number[] = [];
  const idx: number[] = [];
  // 우현(+z) · 좌현(-z) 두 벌. 좌현은 감는 방향을 뒤집어 바깥을 보게 합니다.
  for (const side of [1, -1]) {
    const base = pos.length / 3;
    for (let i = 0; i <= n; i++) for (const [z, y] of sections[i]) pos.push(xs[i], y, z * side);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < m - 1; j++) {
        const a = base + i * m + j;
        const b = base + (i + 1) * m + j;
        const c = b + 1;
        const d = a + 1;
        if (side === 1) idx.push(a, b, c, a, c, d);
        else idx.push(a, c, b, a, d, c);
      }
    }
  }
  // 선미 판(트랜섬): 단면 0 을 부채꼴로 채움
  const t0 = sections[0];
  const center = pos.length / 3;
  pos.push(xs[0], (t0[0][1] + t0[m - 1][1]) / 2, 0);
  const ring: number[] = [];
  for (let j = 0; j < m; j++) ring.push(j); // 우현 점 번호(첫 벌)
  for (let j = 0; j < m - 1; j++) {
    const sa = ring[j];
    const sb = ring[j + 1];
    idx.push(center, sa, sb); // 우현 쪽 (선미 판은 뒤(-x)를 봅니다)
    const pa = (n + 1) * m + j;
    const pb = pa + 1;
    idx.push(center, pb, pa); // 좌현 쪽
  }
  const hull = new THREE.BufferGeometry();
  hull.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  hull.setIndex(idx);
  hull.computeVertexNormals();

  // 갑판: 정거장마다 좌현 → 우현으로 가로지르는 띠(가운데가 살짝 볼록)
  const dpos: number[] = [];
  const didx: number[] = [];
  const across = 6;
  const duv: number[] = [];
  for (let i = 0; i <= n; i++) {
    const [gz, gy] = sections[i][m - 1];
    for (let j = 0; j <= across; j++) {
      const z = -gz + (2 * gz * j) / across;
      const camber = 0.04 * p.beam * (1 - (z / Math.max(gz, 1e-6)) ** 2);
      dpos.push(xs[i], gy + camber * 0.25, z);
      duv.push(xs[i], z); // 무늬 좌표 = 미터(갑판 널판 무늬가 배 크기와 상관없이 같은 폭)
    }
  }
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < across; j++) {
      const a = i * (across + 1) + j;
      const b = a + across + 1;
      didx.push(a, a + 1, b + 1, a, b + 1, b);
    }
  }
  const deck = new THREE.BufferGeometry();
  deck.setAttribute("position", new THREE.Float32BufferAttribute(dpos, 3));
  deck.setAttribute("uv", new THREE.Float32BufferAttribute(duv, 2));
  deck.setIndex(didx);
  deck.computeVertexNormals();
  return { hull, deck };
}

/**
 * 도면용 선(선도). 조선 도면의 기본 세 가지 중 두 가지를 뽑습니다.
 * - sections: 단면선(정면도에 겹쳐 그림) — 몇 개의 정거장에서 자른 선체 모양
 * - waterlines: 수선(평면도에 그림) — 여러 높이에서 수평으로 자른 선체 윤곽
 */
export function hullLines(p: HullParams, stationCount = 10, waterlineCount = 4) {
  const sections: THREE.Vector3[][] = [];
  for (let i = 0; i <= stationCount; i++) {
    const s = i / stationCount;
    const x = (s - 0.5) * p.length;
    const half = sectionPoints(p, s);
    const line = [...half.map(([z, y]) => new THREE.Vector3(x, y, -z)).reverse(), ...half.slice(1).map(([z, y]) => new THREE.Vector3(x, y, z))];
    sections.push(line);
  }
  const waterlines: THREE.Vector3[][] = [];
  const q = full(p);
  for (let w = 1; w <= waterlineCount; w++) {
    const level = -q.draft + ((q.draft + q.freeboard) * w) / (waterlineCount + 1);
    const line: THREE.Vector3[] = [];
    for (let i = 0; i <= STATIONS; i++) {
      const s = i / STATIONS;
      const z = widthAtLevel(sectionPoints(p, s), level);
      if (z !== null) line.push(new THREE.Vector3((s - 0.5) * p.length, level, z));
    }
    if (line.length > 1) waterlines.push(line, line.map((v) => new THREE.Vector3(v.x, v.y, -v.z)));
  }
  return { sections, waterlines };
}

/** 갑판 가장자리 선(우현). 방현재 · 계선주 자리를 잡을 때 씁니다. [x, y, z] */
export function gunwaleLine(p: HullParams, count = 32): [number, number, number][] {
  return Array.from({ length: count + 1 }, (_, i) => {
    const s = i / count;
    const sec = sectionPoints(p, s);
    const [z, y] = sec[sec.length - 1];
    return [(s - 0.5) * p.length, y, z];
  });
}

/** 물높이(y = 0)에서 선체 윤곽(우현 반폭). 물에 닿는 곳의 물거품 띠를 그릴 때 씁니다. [x, z] */
export function waterlineOutline(p: HullParams, count = 40): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i <= count; i++) {
    const s = i / count;
    const z = widthAtLevel(sectionPoints(p, s), 0);
    if (z !== null) out.push([(s - 0.5) * p.length, z]);
  }
  return out;
}

/** 단면(용골 → 갑판, 높이가 계속 올라감)에서 높이 level 일 때의 반폭. 단면 밖이면 null */
export function widthAtLevel(section: [number, number][], level: number): number | null {
  for (let j = 0; j < section.length - 1; j++) {
    const [z0, y0] = section[j];
    const [z1, y1] = section[j + 1];
    if (level >= y0 && level <= y1 && y1 > y0) return z0 + ((level - y0) / (y1 - y0)) * (z1 - z0);
  }
  return null;
}
