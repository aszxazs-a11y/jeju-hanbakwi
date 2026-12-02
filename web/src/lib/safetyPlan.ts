// 안전 배치도 계산 — 구명 · 소방 설비와 항해등을 어디에 둘지 "규칙"으로 정합니다. (docs/drawing-research.md 5단계)
// 실제 안전 배치도(IMO A.952 기호)는 설비 위치 · 탈출로 · 집합 장소를 GA 위에 표시합니다.
// 여기서는 배치 원칙만 따른 개념 배치입니다(수량 · 위치 모두 가정, 법정 요건을 따진 것이 아님):
//   구명환은 양현(P/S), 집합 장소는 선미 쪽 열린 갑판, 소화기는 객실 · 조타 위치 옆, 배터리 · 수소 구역은 고정식 소화 + 가스 감지,
//   항해등은 좌현 빨강 · 우현 초록 · 선미 흰색(국제 해상 충돌 예방 규칙의 색 약속). 무인선에는 사람용 구명 설비를 두지 않습니다.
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
  | "nav-allround";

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

export function safetyPlan(p: HullParams, parts: LabeledPart[], manned: boolean) {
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
  }

  // 탈출로: 객실 · 조타 위치 → 집합 장소
  const routes = manned ? parts.filter((q) => CABIN.test(q.name)).map((q) => [center(q), { x: center(q).x, z: muster.z }, muster]) : [];
  return { items, routes, muster: manned ? muster : null };
}

/** 범례용 수량 */
export function countKinds(items: SafetyItem[]) {
  const out = new Map<SafetyKind, number>();
  for (const i of items) out.set(i.kind, (out.get(i.kind) ?? 0) + 1);
  return out;
}
