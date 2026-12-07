// 도면(3면도) 계산: 같은 3D 모형에서 모서리 선을 뽑아 측면도 · 평면도 · 정면도로 그립니다.
// 선체에는 곡면 생성기가 만든 단면선 · 수선(선도)을 옅게 겹칩니다. 안쪽 부품은 점선.
import * as THREE from "three";

export type Rect = { x: number; y: number; w: number; h: number };
export type ShipSize = { L: number; H: number; B: number };

/**
 * 도면 배치(화면 픽셀, 왼쪽 위 기준). 왼쪽 위 측면도, 그 아래 평면도, 오른쪽 위 정면도.
 * 세 그림이 같은 축척(scale = 1m 당 픽셀)이라 길이 · 폭 · 높이가 서로 맞습니다.
 */
export function blueprintLayout(width: number, height: number, size: ShipSize, pad = 16, title = 18) {
  const scale = Math.max(
    0.1,
    Math.min((width - 3 * pad) / (size.L + size.B), (height - 3 * pad - 2 * title) / (size.H + size.B)),
  );
  const used = (size.L + size.B) * scale + pad;
  const left = Math.max(pad, (width - used) / 2);
  // 세로도 가운데로(남는 공간이 위아래로 고르게)
  const usedH = (size.H + size.B) * scale + pad + 2 * title;
  const top = Math.max(pad + title, (height - usedH) / 2 + title);
  const profile: Rect = { x: left, y: top, w: size.L * scale, h: size.H * scale };
  const plan: Rect = { x: left, y: profile.y + profile.h + pad + title, w: size.L * scale, h: size.B * scale };
  const front: Rect = { x: left + profile.w + pad, y: top, w: size.B * scale, h: size.H * scale };
  return { scale, profile, plan, front };
}

/**
 * 시트 틀의 실제 크기(소수 px)를 그림 크기로: 내림합니다.
 * clientWidth 처럼 반올림하면 화면 배율(예: 80%)에 따라 그림이 틀보다 1px 미만 커지고,
 * 그러면 스크롤 막대가 생겼다 → 틀이 줄어 그림을 줄이면 사라졌다 → 다시 커지기를 되풀이해 시트가 떨립니다.
 */
export function sheetSize(width: number, height: number) {
  return { w: Math.max(0, Math.floor(width)), h: Math.max(0, Math.floor(height)) };
}

/**
 * 늑골(프레임) 번호 위치: 선미 끝(x0)에서 spacing 간격. 큰 배는 1m, 작은 배는 0.5m 간격.
 * 돌려주는 값: [{ n, x }] — n 은 늑골 번호(선미 0번)
 */
export function frameStations(x0: number, x1: number) {
  const spacing = x1 - x0 >= 11 ? 1 : 0.5;
  const out: { n: number; x: number }[] = [];
  for (let n = 0; x0 + n * spacing <= x1 + 1e-6; n++) out.push({ n, x: x0 + n * spacing });
  return { spacing, frames: out };
}

/**
 * 도면 세트의 시트 목록. 실제 도면은 한 장이 아니라 여러 장 세트이고 "SHEET 1 OF 2" 처럼 번호를 붙입니다.
 * code = 도면번호 가운데 종류 기호(GA 일반배치도, LP 선도 …). 순서는 실제 세트처럼 배치 → 선형 → 계산 → 계통
 */
export const DRAWING_SHEETS = [
  { id: "ga", ko: "일반배치도", en: "GENERAL ARRANGEMENT", code: "GA" },
  { id: "decks", ko: "갑판별 평면도", en: "DECK PLANS", code: "DP" },
  { id: "lines", ko: "선도", en: "LINES PLAN", code: "LP" },
  { id: "hydro", ko: "정수력 곡선", en: "HYDROSTATIC CURVES", code: "HC" },
  { id: "tanks", ko: "탱크 · 구획 배치도", en: "TANK & COMPARTMENT PLAN", code: "TP" },
  { id: "safety", ko: "안전 배치도", en: "SAFETY PLAN", code: "SP" },
  { id: "sld", ko: "추진 · 전기 계통도", en: "SINGLE LINE DIAGRAM", code: "ED" },
] as const;
export type SheetId = (typeof DRAWING_SHEETS)[number]["id"];

/** 시트별 도면번호 · 시트 번호: ("JJ-01-GA-001", "lines") → { no: "JJ-01-LP-003", of: "SHEET 3 OF 7" } */
export function sheetInfo(baseNo: string, id: SheetId) {
  const i = DRAWING_SHEETS.findIndex((s) => s.id === id);
  const sheet = DRAWING_SHEETS[i];
  const no = baseNo.replace(/-GA-\d+$/, `-${sheet.code}-${String(i + 1).padStart(3, "0")}`);
  return { no, of: `SHEET ${i + 1} OF ${DRAWING_SHEETS.length}`, ...sheet };
}

/**
 * 표제란에 적는 축척. 화면에서는 창 크기에 따라 그림 크기가 바뀌므로, "이 시트를 A3(가로 420mm)에 꽉 차게 뽑았을 때"를 기준으로 적습니다.
 * s = 1m 당 픽셀, sheetW = 시트 가로 픽셀. 그림이 모형에서 같은 배율로 뽑은 것이라 NTS(축척 없음)가 아닙니다.
 */
export function printScale(s: number, sheetW: number, paperMm = 420) {
  if (!(s > 0) || !(sheetW > 0)) return "NTS";
  const n = (1000 * sheetW) / (paperMm * s);
  const step = n >= 100 ? 10 : n >= 20 ? 5 : 1;
  return `약 1:${Math.round(n / step) * step} (A3)`;
}

/** 사람이 읽는 치수 글자. 소수 첫째 자리까지(.0 은 뺌) */
export function formatMeters(m: number) {
  const r = Math.round(m * 10) / 10;
  return `${Number.isInteger(r) ? r : r.toFixed(1)}m`;
}

/** 실제 도면처럼 mm 단위 치수(천 단위 쉼표): 12 → "12,000" */
export function formatMm(m: number) {
  return Math.round(m * 1000).toLocaleString("en-US");
}

export type Part = { name: string; x0: number; x1: number };
export type Compartment = { name: string; x0: number; x1: number; kind: "peak" | "tank" | "space" | "void" };

/** 장비 이름 → 그 장비가 놓인 공간 이름. 실제 도면의 구획표는 장비가 아니라 공간 이름(모터실 · 배터리실 · 어창 …)을 적습니다. */
const SPACE_NAMES: [RegExp, string][] = [
  [/배터리/, "배터리실"],
  [/연료전지/, "연료전지실"],
  [/수소/, "수소 탱크실"],
  [/모터|추진/, "모터실"],
  [/수조|어획|어창/, "어창"],
  [/제어기/, "제어기실"],
  [/식수|청수/, "청수 탱크"],
];
export function spaceName(names: string[]): string {
  const out: string[] = [];
  for (const n of names) {
    const space = SPACE_NAMES.find(([re]) => re.test(n))?.[1] ?? n;
    if (!out.includes(space)) out.push(space);
  }
  return out.join(" · ");
}

/**
 * 수밀격벽(WT BHD)과 구획을 정합니다(개념). 실제 소형선처럼
 *  - 선미 격벽: 선미에서 전장의 8%, 선수(충돌) 격벽: 선수에서 전장의 10%
 *  - 그 사이는 갑판 아래 안쪽 부품(배터리 · 모터 · 탱크 …)이 겹치면 한 구획으로 묶고, 구획 이름은 공간 이름(spaceName)
 *  - 구획은 장비 둘레에 여유만 두고 끊습니다. 장비가 없는 긴 구간(전장의 12% 초과)은 따로 빈 공간(VOID)으로 나눕니다
 *    (한 구획이 배 길이의 절반을 차지하면, 그 한 칸에 물이 들 때 배가 버티지 못합니다 — 구획을 나누는 까닭)
 * 배터리 · 연료전지 · 탱크 · 수조는 '탱크류'(도면에서 빗금). 부품이 없으면 사이 전체가 빈 공간(VOID).
 */
export function compartments(parts: Part[], L: number, round = false) {
  const xa = -L / 2;
  const xb = L / 2;
  // 원형 부유체는 앞뒤(선수 · 선미)가 없어 끝 격벽 · 끝 공간을 두지 않습니다
  const ap = round ? xa : xa + L * 0.08;
  const fp = round ? xb : xb - L * 0.1;
  const inside = parts
    .filter((p) => p.x1 > ap && p.x0 < fp)
    .map((p) => ({ name: p.name, x0: Math.max(p.x0, ap), x1: Math.min(p.x1, fp) }))
    .sort((a, b) => a.x0 - b.x0);
  const groups: { x0: number; x1: number; names: string[] }[] = [];
  for (const p of inside) {
    const last = groups[groups.length - 1];
    if (last && p.x0 <= last.x1 + 0.3) {
      last.x1 = Math.max(last.x1, p.x1);
      if (!last.names.includes(p.name)) last.names.push(p.name);
    } else groups.push({ x0: p.x0, x1: p.x1, names: [p.name] });
  }
  const tankLike = /배터리|연료전지|탱크|수조/;
  const margin = Math.max(0.3, L * 0.03); // 장비 둘레 여유(정비 공간)
  const minVoid = round ? Infinity : L * 0.12; // 이보다 긴 빈 구간은 따로 구획(원형은 몸통이 작아 나누지 않음)
  const mid: Compartment[] = [];
  let cursor = ap; // 지금까지 구획을 채운 자리
  groups.forEach((g, i) => {
    const next = groups[i + 1];
    let start = cursor;
    const want = Math.max(ap, g.x0 - margin);
    if (want - cursor > minVoid) {
      mid.push({ name: "빈 공간 VOID", x0: cursor, x1: want, kind: "void" });
      start = want;
    }
    let end: number;
    if (!next) {
      const stop = Math.min(fp, g.x1 + margin);
      end = fp - stop > minVoid ? stop : fp;
    } else {
      const gap = next.x0 - margin - (g.x1 + margin);
      end = gap > minVoid ? g.x1 + margin : (g.x1 + next.x0) / 2;
    }
    const raw = g.names.join(" · ");
    mid.push({ name: spaceName(g.names), x0: start, x1: end, kind: tankLike.test(raw) ? "tank" : "space" });
    cursor = end;
  });
  if (cursor < fp - 1e-9) mid.push({ name: "빈 공간 VOID", x0: cursor, x1: fp, kind: "void" });
  const rooms: Compartment[] = round
    ? mid
    : [{ name: "선미 격실 AFT PEAK", x0: xa, x1: ap, kind: "peak" }, ...mid, { name: "선수 격실 FORE PEAK", x0: fp, x1: xb, kind: "peak" }];
  // 격벽 = 구획 사이마다. 원형은 바깥 벽이 곧 몸통이라 안쪽 경계만
  const bulkheads = rooms.slice(1).map((r) => r.x0);
  return { bulkheads, rooms };
}

export type BlueprintColors = { line: number; inner: number; accent: number };

/** 모형에서 도면 선을 뽑습니다. 돌려받은 그룹은 다 쓰면 disposeShip 으로 치워 주세요. */
export function blueprintLines(ship: THREE.Object3D, colors: BlueprintColors) {
  ship.updateMatrixWorld(true);
  const group = new THREE.Group();
  const edgeMat = new THREE.LineBasicMaterial({ color: colors.line });
  const innerMat = new THREE.LineDashedMaterial({ color: colors.inner, dashSize: 0.18, gapSize: 0.12 });
  const faintMat = new THREE.LineBasicMaterial({ color: colors.line, transparent: true, opacity: 0.32 });
  ship.traverse((o) => {
    if (o instanceof THREE.Mesh && !o.userData.noDrawing) {
      const edges = new THREE.EdgesGeometry(o.geometry, 28);
      edges.applyMatrix4(o.matrixWorld);
      const line = new THREE.LineSegments(edges, o.userData.interior ? innerMat : edgeMat);
      if (o.userData.interior) line.computeLineDistances();
      group.add(line);
    }
    // 선도는 선체 물체(블렌더 모형은 조각들을 묶은 Group)에 붙어 있습니다
    const lines = o.userData.hullLines as { sections: THREE.Vector3[][]; waterlines: THREE.Vector3[][] } | undefined;
    if (lines) {
      for (const pts of [...lines.sections, ...lines.waterlines]) {
        const g = new THREE.BufferGeometry().setFromPoints(pts);
        g.applyMatrix4(o.matrixWorld);
        group.add(new THREE.Line(g, faintMat));
      }
    }
  });
  const box = new THREE.Box3().setFromObject(group);
  // 물높이(수선) 기준선: 측면도 · 정면도에 가로 점선
  const span = box.getSize(new THREE.Vector3()).length();
  const wl = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-span, 0, 0),
    new THREE.Vector3(span, 0, 0),
    new THREE.Vector3(0, 0, -span),
    new THREE.Vector3(0, 0, span),
  ]);
  const wlLine = new THREE.LineSegments(wl, new THREE.LineDashedMaterial({ color: colors.accent, dashSize: 0.3, gapSize: 0.2 }));
  wlLine.computeLineDistances();
  group.add(wlLine);
  return { group, box };
}

/** 세 방향 직교 카메라. box = 배를 감싼 상자(미터) */
export function blueprintCameras(box: THREE.Box3) {
  const c = box.getCenter(new THREE.Vector3());
  const s = box.getSize(new THREE.Vector3());
  const far = 1000;
  const make = (w: number, h: number) => new THREE.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, 0.1, far * 2);
  const profile = make(s.x, s.y);
  profile.position.set(c.x, c.y, c.z + far);
  profile.lookAt(c);
  const plan = make(s.x, s.z);
  plan.up.set(0, 0, -1);
  plan.position.set(c.x, c.y + far, c.z);
  plan.lookAt(c);
  const front = make(s.z, s.y);
  front.position.set(c.x + far, c.y, c.z);
  front.lookAt(c);
  return { profile, plan, front, size: { L: s.x, H: s.y, B: s.z } as ShipSize };
}

/**
 * 같은 크기 그림 n 개(L × B 미터)를 한 영역에 가장 크게 놓는 배치. 1열 ~ n열을 모두 따져 축척이 가장 큰 것을 고릅니다.
 * (긴 배는 위아래로 쌓고, 원형 부유체처럼 짧은 배는 옆으로 나란히) titleH = 그림마다 위 제목 자리, gap = 그림 사이
 */
export function gridLayout(area: Rect, L: number, B: number, n: number, titleH = 34, gap = 28) {
  let best = { s: 0, cols: 1, rows: n };
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols);
    const s = Math.min((area.w - (cols - 1) * gap) / (cols * L), (area.h - rows * titleH - (rows - 1) * gap) / (rows * B));
    if (s > best.s) best = { s, cols, rows };
  }
  const { s, cols, rows } = best;
  const usedW = cols * L * s + (cols - 1) * gap;
  const usedH = rows * (B * s + titleH) + (rows - 1) * gap;
  const x0 = area.x + (area.w - usedW) / 2;
  const y0 = area.y + (area.h - usedH) / 2;
  const rects: Rect[] = Array.from({ length: n }, (_, i) => ({
    x: x0 + (i % cols) * (L * s + gap),
    y: y0 + Math.floor(i / cols) * (B * s + titleH + gap) + titleH,
    w: L * s,
    h: B * s,
  }));
  return { s, rects };
}

/**
 * 번호 원(지름 약 15px)이 겹치지 않게 자리를 고릅니다. 겹치면 위아래로 번갈아 조금씩 비켜 놓습니다.
 * pts = 원래 자리(화면 px). 돌려주는 값 = 같은 순서의 새 자리
 */
export function spreadMarks(pts: { x: number; y: number }[], gap = 17) {
  const placed: { x: number; y: number }[] = [];
  for (const p of pts) {
    let y = p.y;
    for (let k = 1; placed.some((q) => Math.hypot(q.x - p.x, q.y - y) < gap) && k < 12; k++) y = p.y + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * gap;
    placed.push({ x: p.x, y });
  }
  return placed;
}
