// 일반배치도(GA) 기호 — 문 · 사다리 · 해치 · 계선주 · 구명환 · 구명뗏목.
// 블렌더 모형에 '기호 자리' 빈 점(userData.sym)을 심어 두고, 도면은 그 자리에 실제 GA 관례대로 기호를 그립니다.
// (문 = 벽 틈 + 여닫는 호, 해치 = X 친 사각, 사다리 = 가로대 + VL, 계선주 = 쌍기둥 동그라미). docs/drawing-research.md 2단계
import { ROOF_FROM } from "./deckPlans";

export type SymKind = "door" | "ladder" | "hatch" | "bollard" | "lifebuoy" | "liferaft";

export const SYMBOL_KINDS: Record<SymKind, { ko: string; abbr: string }> = {
  door: { ko: "문(여닫는 방향)", abbr: "DR" },
  ladder: { ko: "사다리", abbr: "VL" },
  hatch: { ko: "해치", abbr: "HT" },
  bollard: { ko: "계선주", abbr: "BT" },
  lifebuoy: { ko: "구명환", abbr: "LB" },
  liferaft: { ko: "구명뗏목", abbr: "LR" },
};

export const isSymKind = (k: unknown): k is SymKind => typeof k === "string" && k in SYMBOL_KINDS;

export type GaSymbol = {
  kind: SymKind;
  x: number;
  y: number;
  z: number;
  w: number; // 폭(m, 배 폭 방향) — 0 이면 기호 기본 크기
  l: number; // 길이(m, 해치 · 뗏목)
  fx: number; // 바깥쪽 방향(평면, 단위 벡터) — 문이 열리는 쪽
  fz: number;
};

/** 기호가 어느 평면에 그려질지: 지붕 위(사다리 꼭대기 등)는 지붕 평면, 나머지는 주갑판 평면 */
export function symbolLevel(s: GaSymbol, deckY: number): "roof" | "main" {
  return s.y > deckY + ROOF_FROM ? "roof" : "main";
}

/** 기호 종류별 개수(범례에 "× n") — 나온 순서 유지 */
export function countSymbols(list: GaSymbol[]) {
  const m = new Map<SymKind, number>();
  for (const s of list) m.set(s.kind, (m.get(s.kind) ?? 0) + 1);
  return m;
}

/**
 * 문 기호 좌표(평면, 미터): 벽 틈(문 폭) 양 끝 a · b, 경첩 쪽 a 에서 바깥으로 연 문짝 끝 c.
 * 호는 c → b(문짝이 닫히는 길). 실제 GA 처럼 바깥으로 여는 문으로 그립니다.
 */
export function doorGeometry(s: GaSymbol) {
  const w = s.w || 0.8;
  const tx = -s.fz; // 벽 방향(바깥 방향에 수직)
  const tz = s.fx;
  const a = { x: s.x - (tx * w) / 2, z: s.z - (tz * w) / 2 };
  const b = { x: s.x + (tx * w) / 2, z: s.z + (tz * w) / 2 };
  const c = { x: a.x + s.fx * w, z: a.z + s.fz * w };
  return { a, b, c, r: w };
}
