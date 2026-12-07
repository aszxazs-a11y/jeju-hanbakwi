// 안전 배치도 계산 — 구명 · 소방 설비와 항해등을 어디에 둘지 "규칙"으로 정합니다. (docs/drawing-research.md 5단계)
// 실제 안전 배치도는 설비 위치 · 탈출로 · 집합 장소를 GA 위에 국제 표준 기호로 표시합니다.
// (소방 설비 기호 = IMO A.952(23), 구명 설비 · 탈출로 기호 = IMO A.1116(30) — 예전 A.760(18))
// 여기서는 배치 원칙만 따른 개념 배치입니다(수량 · 위치 모두 가정, 법정 요건을 따진 것이 아님):
//   구명환은 양현(P/S), 집합 장소는 선미 쪽 열린 갑판, 소화기는 객실 · 조타 위치 옆, 배터리 · 수소 구역은 고정식 소화 + 가스 감지,
//   항해등은 좌현 빨강 · 우현 초록 · 선미 흰색(국제 해상 충돌 예방 규칙의 색 약속). 무인선에는 사람용 구명 설비를 두지 않습니다.
//   잠수(해녀 물질) 작업을 돕는 배는 다른 배가 피해 가도록 A기(단단한 판, 높이 1m 이상)와 조종제한등(홍 · 백 · 홍)을 답니다(같은 규칙 27조).
import { sectionPoints, type HullParams } from "./hullForm";
import type { LabeledPart } from "./shipScene";
import { isHazard } from "./tankPlan";

export type SafetyKind =
  | "lifebuoy"
  | "liferaft"
  | "lifejacket"
  | "firstaid"
  | "muster"
  | "extinguisher"
  | "fixed"
  | "gas"
  | "estop"
  | "nav-port"
  | "nav-stbd"
  | "nav-stern"
  | "nav-mast"
  | "nav-allround"
  | "nav-ram"
  | "dive-flag";

export type SafetyItem = { kind: SafetyKind; x: number; z: number };

/** 기호 이름(국문 · 영문)과 분류(구명 = life, 소방 = fire, 항해등 = nav) */
export const SAFETY_KINDS: Record<SafetyKind, { ko: string; en: string; group: "life" | "fire" | "nav" }> = {
  lifebuoy: { ko: "구명환", en: "LIFEBUOY", group: "life" },
  liferaft: { ko: "구명뗏목", en: "LIFERAFT", group: "life" },
  lifejacket: { ko: "구명조끼 보관", en: "LIFEJACKETS", group: "life" },
  firstaid: { ko: "구급함", en: "FIRST AID", group: "life" },
  muster: { ko: "집합 장소", en: "MUSTER STATION", group: "life" },
  extinguisher: { ko: "휴대식 소화기", en: "PORTABLE EXTINGUISHER", group: "fire" },
  fixed: { ko: "고정식 소화 설비", en: "FIXED FIRE SYSTEM", group: "fire" },
  gas: { ko: "수소 가스 감지기", en: "H₂ GAS DETECTOR", group: "fire" },
  estop: { ko: "비상 정지", en: "EMERGENCY STOP", group: "fire" },
  "nav-port": { ko: "좌현등(빨강)", en: "PORT LIGHT", group: "nav" },
  "nav-stbd": { ko: "우현등(초록)", en: "STBD LIGHT", group: "nav" },
  "nav-stern": { ko: "선미등(흰색)", en: "STERN LIGHT", group: "nav" },
  "nav-mast": { ko: "마스트등(흰색)", en: "MASTHEAD LIGHT", group: "nav" },
  "nav-allround": { ko: "정박등(흰색 전주)", en: "ANCHOR LIGHT", group: "nav" },
  "nav-ram": { ko: "물질 중 조종제한등(홍백홍)", en: "RAM LIGHTS R-W-R", group: "nav" },
  "dive-flag": { ko: "물질 중 잠수기(A기)", en: "CODE FLAG A · RIGID", group: "nav" },
};

const CABIN = /조타|객실|휴게|쉼터|승객|침실/;
const HELM = /조타/;
const SEATS = /좌석|승객석|객실|휴게/;

/** 갑판 가장자리 반폭(쌍동선은 바깥 선체 바깥쪽 끝까지) */
export function outerEdge(p: HullParams, x: number) {
  const sec = sectionPoints(p, x / p.length + 0.5);
  return sec[sec.length - 1][0] + (p.spacing ?? 0);
}

const center = (q: LabeledPart) => ({ x: (q.min[0] + q.max[0]) / 2, z: (q.min[2] + q.max[2]) / 2 });

/**
 * manned = 사람이 타는 배(구명 설비 · 탈출로), diving = 잠수(해녀 물질) 작업을 돕는 배(A기 · 조종제한등),
 * minDist = 기호끼리 띄울 거리(m, 기호 지름쯤). 0 이면 겹쳐도 그대로 둡니다.
 */
export function safetyPlan(p: HullParams, parts: LabeledPart[], manned: boolean, diving = false, minDist = 0) {
  const L = p.length;
  const round = p.plan === "round";
  const R = L / 2;
  const items: SafetyItem[] = [];
  const add = (kind: SafetyKind, x: number, z: number) => items.push({ kind, x, z });
  const edge = (x: number) => outerEdge(p, x) * 0.82; // 난간 안쪽

  // 구명 설비(사람이 타는 배만)
  const muster = round ? { x: -R * 0.5, z: 0 } : { x: -0.3 * L, z: 0 };
  if (manned) {
    if (round) for (const a of [45, 135, 225, 315]) add("lifebuoy", R * 0.82 * Math.cos((a * Math.PI) / 180), R * 0.82 * Math.sin((a * Math.PI) / 180));
    else for (const x of L >= 12 ? [-0.2 * L, 0.2 * L] : [0]) for (const side of [-1, 1]) add("lifebuoy", x, side * edge(x));
    add("liferaft", round ? -R * 0.78 : -0.36 * L, round ? 0 : -edge(-0.36 * L) * 0.75);
    add("muster", muster.x, muster.z);
    for (const q of parts.filter((q) => SEATS.test(q.name))) add("lifejacket", center(q).x, center(q).z);
    const kit = parts.find((q) => q.name.includes("구급함")) ?? parts.find((q) => HELM.test(q.name)) ?? parts.find((q) => CABIN.test(q.name));
    if (kit) add("firstaid", center(kit).x, center(kit).z + (kit.name.includes("구급함") ? 0 : 0.4));
    for (const q of parts.filter((q) => CABIN.test(q.name))) add("extinguisher", q.max[0], center(q).z);
  }
  // 소방: 위험 구역 장비마다 고정식 소화, 수소 · 연료전지는 가스 감지기
  for (const q of parts.filter((q) => isHazard(q.name))) {
    const c = center(q);
    add("fixed", c.x, c.z);
    if (/수소|연료전지/.test(q.name)) add("gas", c.x + 0.6, c.z);
  }
  // 비상 정지: 조타 위치(무인선은 자율운항 제어기 — 원격 정지 수신)
  const stop = parts.find((q) => HELM.test(q.name)) ?? parts.find((q) => q.name.includes("제어기"));
  if (stop) add("estop", center(stop).x - 0.4, center(stop).z);

  // 항해등
  if (round) add("nav-allround", 0, 0);
  else {
    const xs = 0.12 * L;
    add("nav-port", xs, -edge(xs));
    add("nav-stbd", xs, edge(xs));
    add("nav-stern", -L / 2 + 0.15, 0);
    add("nav-mast", 0.05 * L, 0);
    add("nav-allround", 0.3 * L, 0); // 정박등: 닻을 내리고 있을 때 켜는 흰색 전주등(앞쪽 높은 곳)
    if (diving) {
      add("nav-ram", 0.05 * L, 0);
      add("dive-flag", 0.05 * L, 0);
    }
  }

  // 탈출로: 객실 · 조타 위치 → 집합 장소
  const routes = manned ? parts.filter((q) => CABIN.test(q.name)).map((q) => [center(q), { x: center(q).x, z: muster.z }, muster]) : [];
  return { items: minDist > 0 ? spreadItems(items, minDist) : items, routes, muster: manned ? muster : null };
}

/** 자리를 양보하지 않는 순서: 항해등 · 깃발(달 곳이 정해짐) → 구명환 · 뗏목 · 집합 장소 → 나머지 */
const rank = (k: SafetyKind) => (SAFETY_KINDS[k].group === "nav" ? 0 : k === "lifebuoy" || k === "liferaft" || k === "muster" ? 1 : 2);

/**
 * 기호가 서로 포개지지 않게 떼어 놓습니다(도면에서 기호가 겹치면 무엇이 몇 개인지 읽을 수 없음).
 * 먼저 자리 잡은 기호와 minDist 보다 가까우면, 제자리 둘레(앞뒤 → 좌우 → 대각선, 점점 멀리)에서 빈 자리를 찾아 옮깁니다.
 * 돌려주는 순서는 받은 순서 그대로입니다.
 */
export function spreadItems(items: SafetyItem[], minDist: number): SafetyItem[] {
  const out = items.map((i) => ({ ...i }));
  const order = out.map((_, i) => i).sort((a, b) => rank(out[a].kind) - rank(out[b].kind) || a - b);
  const placed: SafetyItem[] = [];
  const free = (x: number, z: number) => placed.every((q) => Math.hypot(q.x - x, q.z - z) >= minDist - 1e-9);
  const steps: [number, number][] = [];
  for (let ring = 1; ring <= 4; ring++) {
    const d = ring * minDist;
    steps.push([-d, 0], [d, 0], [0, d], [0, -d], [-d, d], [d, d], [-d, -d], [d, -d]);
  }
  for (const i of order) {
    const it = out[i];
    if (!free(it.x, it.z)) {
      const spot = steps.find(([dx, dz]) => free(it.x + dx, it.z + dz));
      if (spot) {
        it.x += spot[0];
        it.z += spot[1];
      }
    }
    placed.push(it);
  }
  return out;
}

/** 범례용 수량 */
export function countKinds(items: SafetyItem[]) {
  const out = new Map<SafetyKind, number>();
  for (const i of items) out.set(i.kind, (out.get(i.kind) ?? 0) + 1);
  return out;
}
