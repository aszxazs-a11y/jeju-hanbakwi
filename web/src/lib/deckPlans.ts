// 갑판별 평면도 계산 — 실제 GA 세트처럼 층마다 평면을 따로 그립니다(지붕 · 주갑판 · 갑판 아래).
// 주갑판 평면은 실제 관례대로 갑판 위 일정 높이(1.2m)에서 수평으로 자른 단면이라, 벽 · 좌석 · 장비 배치가 보입니다.
import type { LabeledPart } from "./shipScene";

/** 주갑판 평면을 자르는 높이(갑판 위, m). 실제 도면은 보통 창 아래 · 사람 허리 높이에서 자름 */
export const DECK_CUT = 1.2;
/** 이 높이(갑판 위)보다 위에서 시작하는 부품은 지붕 · 위 갑판 것으로 봅니다 */
export const ROOF_FROM = 1.6;

export type Level = "roof" | "main" | "below";

export function deckLevels(deckY: number) {
  return [
    { id: "roof" as Level, ko: "지붕 · 위 갑판 평면", en: "ROOF / TOP PLAN", cut: undefined },
    { id: "main" as Level, ko: "주갑판 평면", en: `MAIN DECK · 갑판 위 ${DECK_CUT * 1000} 단면`, cut: deckY + DECK_CUT },
    { id: "below" as Level, ko: "갑판 아래 평면", en: "BELOW DECK · 갑판 바로 아래 단면", cut: deckY - 0.02 },
  ];
}

/** 부품이 어느 층 평면에 이름이 붙을지 */
export function partLevel(p: LabeledPart, deckY: number): Level {
  const cy = (p.min[1] + p.max[1]) / 2;
  // 갑판 아래 평면에는 선체 안쪽 부품만. 방현재 · 수중익처럼 바깥에 붙은 낮은 부품은 주갑판 평면에서 보임
  if (cy < deckY) return p.interior ? "below" : "main";
  if (p.min[1] > deckY + ROOF_FROM) return "roof";
  return "main";
}

const ORDER: Level[] = ["roof", "main", "below"];

/** 층 순서(위 → 아래), 층 안에서는 선수 → 선미 순으로 번호 */
export function numberParts(parts: LabeledPart[], deckY: number) {
  return parts
    .map((p) => ({ name: p.name, level: partLevel(p, deckY), x: (p.min[0] + p.max[0]) / 2, z: (p.min[2] + p.max[2]) / 2 }))
    .sort((a, b) => ORDER.indexOf(a.level) - ORDER.indexOf(b.level) || b.x - a.x)
    .map((p, i) => ({ ...p, n: i + 1 }));
}
