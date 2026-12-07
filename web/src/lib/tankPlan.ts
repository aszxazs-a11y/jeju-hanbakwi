// 탱크 · 구획 배치도 계산 — 수밀격벽으로 나뉜 구획마다 형상 용적(선체 모양으로 계산)과 위험 구역을 정합니다.
// 실제 탱크 배치도(Tank Plan)는 구획 · 탱크 이름 · 늑골 범위 · 용량 표를 담습니다. (docs/drawing-research.md)
// 용량은 "선체 안쪽 빈 공간의 부피"를 선형 숫자로 적분한 값이라 지어낸 숫자가 아니지만,
// 외판 · 구조 · 장비가 차지하는 부피를 빼지 않았으므로 실제 탱크 용량이 아닙니다(형상 용적).
import { compartments, type Compartment } from "./blueprint";
import { deckY, sectionPoints, type HullParams } from "./hullForm";
import { halfSectionArea } from "./hydrostatics";
import type { LabeledPart } from "./shipScene";

/** 배터리 · 수소 · 연료전지는 화재 · 누출 위험이 있어 실제 도면에 위험 구역(HAZARDOUS AREA)으로 따로 표시합니다 */
export const isHazard = (name: string) => /배터리|수소|연료전지/.test(name);

/** 위험 구역 여유(장비 둘레, m) — 개념 표시용 가정 값 */
export const HAZARD_MARGIN = 0.5;

/** 위험 구역 안에 있으면 안 되는 것: 사람이 머무는 곳(가스가 새면 위험)과 머리 위로 짐이 지나가는 장비(떨어지면 탱크를 침) */
const KEEP_CLEAR = /조타|객실|승객|휴게|쉼터|침실|좌석|크레인/;

/**
 * 갑판 위 위험 구역(수소 탱크 둘레)과 겹치는 거주 구역 · 크레인을 찾습니다.
 * 개념 배치가 놓친 설계 과제를 도면이 스스로 드러내게 하려는 것(숨기지 않고 '검토 필요'로 표시).
 * 겹침은 장비 상자에 여유(HAZARD_MARGIN)를 더한 상자끼리 3방향 모두 겹칠 때.
 */
export function hazardConflicts(parts: LabeledPart[]): { zone: string; near: string[] }[] {
  const out: { zone: string; near: string[] }[] = [];
  for (const h of parts.filter((q) => isHazard(q.name) && !q.interior)) {
    const near = parts
      .filter((q) => q !== h && KEEP_CLEAR.test(q.name) && [0, 1, 2].every((k) => q.min[k] < h.max[k] + HAZARD_MARGIN && q.max[k] > h.min[k] - HAZARD_MARGIN))
      .map((q) => q.name);
    if (near.length) out.push({ zone: h.name, near: [...new Set(near)] });
  }
  return out;
}

/** x0 ~ x1 사이 선체 안쪽(용골 ~ 갑판) 부피. 쌍동선은 두 선체 합 */
export function compartmentVolume(p: HullParams, x0: number, x1: number, n = 24) {
  if (x1 <= x0) return 0;
  let v = 0;
  let prev = 0;
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    const sec = sectionPoints(p, x / p.length + 0.5);
    const a = 2 * halfSectionArea(sec, Infinity).area;
    if (i > 0) v += ((a + prev) / 2) * ((x1 - x0) / n);
    prev = a;
  }
  return v * (p.spacing ? 2 : 1);
}

/** 모형이 선체를 들어 올린 높이(수중익선의 항주 자세). 탱크 배치도는 물 위에 떠 있는 자세로 그리므로 빼 줍니다 */
export function liftOf(p: HullParams, modelDeckY: number) {
  let top = -Infinity;
  for (let i = 0; i <= 40; i++) top = Math.max(top, deckY(p, i / 40));
  return Math.max(0, modelDeckY - top);
}

export type TankRoom = Compartment & { volume: number; hazard: boolean; fr: [number, number] };

/**
 * 구획 · 위험 구역 계산.
 * parts = 모형의 이름표 부품, modelDeckY = 모형의 선체 꼭대기 높이, spacing = 늑골 간격
 */
export function tankPlan(p: HullParams, parts: LabeledPart[], modelDeckY: number, spacing: number) {
  const lift = liftOf(p, modelDeckY);
  // 갑판 아래 "안쪽" 부품만(일반배치도와 같은 기준). 튜브 방현재처럼 바깥에 붙은 부품은 높이가 낮아도 구획이 아님
  const below = parts.filter((q) => q.interior && (q.min[1] + q.max[1]) / 2 < modelDeckY);
  const { bulkheads, rooms } = compartments(
    below.map((q) => ({ name: q.name, x0: q.min[0], x1: q.max[0] })),
    p.length,
    p.plan === "round",
  );
  const x0 = -p.length / 2;
  const fr = (x: number) => Math.round((x - x0) / spacing);
  const tanks: TankRoom[] = rooms.map((r) => ({ ...r, volume: compartmentVolume(p, r.x0, r.x1), hazard: isHazard(r.name), fr: [fr(r.x0), fr(r.x1)] }));
  // 갑판 위에 놓인 위험 장비(예: 수소 탱크 저장실) → 장비 둘레 여유를 둔 위험 구역
  const zones = parts
    .filter((q) => isHazard(q.name) && !below.includes(q))
    .map((q) => ({
      name: q.name,
      min: [q.min[0] - HAZARD_MARGIN, q.min[1] - lift - HAZARD_MARGIN, q.min[2] - HAZARD_MARGIN] as [number, number, number],
      max: [q.max[0] + HAZARD_MARGIN, q.max[1] - lift + HAZARD_MARGIN, q.max[2] + HAZARD_MARGIN] as [number, number, number],
    }));
  // 갑판 아래 장비 상자(물 위 자세로 내림)
  const equipment = below.map((q) => ({
    name: q.name,
    hazard: isHazard(q.name),
    min: [q.min[0], q.min[1] - lift, q.min[2]] as [number, number, number],
    max: [q.max[0], q.max[1] - lift, q.max[2]] as [number, number, number],
  }));
  return { bulkheads, rooms: tanks, zones, equipment, lift, total: tanks.reduce((s, r) => s + r.volume, 0), conflicts: hazardConflicts(parts) };
}
