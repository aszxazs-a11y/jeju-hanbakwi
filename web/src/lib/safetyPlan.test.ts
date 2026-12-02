import { describe, expect, it } from "vitest";
import type { HullParams } from "./hullForm";
import { countKinds, outerEdge, safetyPlan } from "./safetyPlan";
import type { LabeledPart } from "./shipScene";
import { HULLS } from "./shipModels";

const P: HullParams = { length: 12, beam: 4, freeboard: 1.1, draft: 0.6, sheer: 0.25 };
const part = (name: string, x: number, z = 0): LabeledPart => ({ name, interior: false, min: [x - 0.5, 1, z - 0.5], max: [x + 0.5, 2, z + 0.5] });

describe("안전 배치도", () => {
  const parts = [part("조타대", 1), part("해녀 좌석", -1), part("배터리 팩", 0)];

  it("사람이 타는 배: 구명환은 좌우 같은 수, 집합 장소 · 구명뗏목 · 구급함이 있다", () => {
    const { items } = safetyPlan(P, parts, true);
    const buoys = items.filter((i) => i.kind === "lifebuoy");
    expect(buoys.length).toBe(4);
    expect(buoys.filter((b) => b.z < 0).length).toBe(buoys.filter((b) => b.z > 0).length);
    const n = countKinds(items);
    expect(n.get("muster")).toBe(1);
    expect(n.get("liferaft")).toBe(1);
    expect(n.get("firstaid")).toBe(1);
  });

  it("항해등: 좌현(빨강)은 왼쪽(-z), 우현(초록)은 오른쪽(+z), 선미등은 맨 뒤", () => {
    const { items } = safetyPlan(P, parts, true);
    expect(items.find((i) => i.kind === "nav-port")!.z).toBeLessThan(0);
    expect(items.find((i) => i.kind === "nav-stbd")!.z).toBeGreaterThan(0);
    expect(items.find((i) => i.kind === "nav-stern")!.x).toBeLessThan(-5);
  });

  it("배터리 · 수소 장비마다 고정식 소화, 수소는 가스 감지기까지", () => {
    const { items } = safetyPlan(P, [...parts, part("수소 탱크", -3)], true);
    expect(items.filter((i) => i.kind === "fixed")).toHaveLength(2);
    expect(items.filter((i) => i.kind === "gas")).toHaveLength(1);
  });

  it("무인선은 사람용 구명 설비 · 탈출로가 없다", () => {
    const { items, routes } = safetyPlan(HULLS.debris_drone, [part("자율운항 제어기", 0), part("배터리", 1)], false);
    for (const k of ["lifebuoy", "liferaft", "lifejacket", "muster"]) expect(items.some((i) => i.kind === k)).toBe(false);
    expect(routes).toHaveLength(0);
    expect(items.some((i) => i.kind === "estop")).toBe(true);
  });

  it("설비는 모두 갑판 안(가장자리 안쪽)에 놓인다", () => {
    for (const p of [P, HULLS.wind_ctv]) {
      const { items } = safetyPlan(p, parts, true);
      for (const i of items) expect(Math.abs(i.z)).toBeLessThanOrEqual(outerEdge(p, i.x) + 1e-6);
    }
  });

  it("원형 부유 쉼터는 둘레에 구명환 4개, 정박등 1개", () => {
    const { items } = safetyPlan(HULLS.floating_shelter, [part("휴게실", 0)], true);
    expect(items.filter((i) => i.kind === "lifebuoy")).toHaveLength(4);
    expect(items.filter((i) => i.kind === "nav-allround")).toHaveLength(1);
    expect(items.some((i) => i.kind === "nav-port")).toBe(false);
  });
});
