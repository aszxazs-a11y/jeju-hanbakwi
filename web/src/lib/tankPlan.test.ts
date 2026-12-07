import { describe, expect, it } from "vitest";
import type { HullParams } from "./hullForm";
import { hydrostaticsAt } from "./hydrostatics";
import type { LabeledPart } from "./shipScene";
import { compartmentVolume, HAZARD_MARGIN, hazardConflicts, isHazard, liftOf, tankPlan } from "./tankPlan";
import { HULLS } from "./shipModels";

const P: HullParams = { length: 12, beam: 4, freeboard: 1.1, draft: 0.6, sheer: 0.25 };
const part = (name: string, x0: number, x1: number, y0: number, y1: number): LabeledPart => ({ name, interior: true, min: [x0, y0, -0.5], max: [x1, y1, 0.5] });

describe("탱크 · 구획 배치도", () => {
  it("배터리 · 수소 · 연료전지만 위험 구역", () => {
    expect(isHazard("배터리 팩")).toBe(true);
    expect(isHazard("수소 탱크 (저장실)")).toBe(true);
    expect(isHazard("수소 연료전지")).toBe(true);
    expect(isHazard("어획물 수조")).toBe(false);
  });

  it("선체 전체 형상 용적은 설계 수선까지 잠긴 부피보다 크다(갑판까지 재므로)", () => {
    const all = compartmentVolume(P, -6, 6);
    expect(all).toBeGreaterThan(hydrostaticsAt(P, 0.6).volume);
    expect(compartmentVolume(P, 1, 1)).toBe(0);
  });

  it("쌍동선은 두 선체 합", () => {
    const one = compartmentVolume({ ...HULLS.debris_drone, spacing: undefined }, -2, 2);
    expect(compartmentVolume(HULLS.debris_drone, -2, 2)).toBeCloseTo(one * 2);
  });

  it("구획 용적을 모두 더하면 선체 전체와 같고, 배터리가 든 구획은 위험 구역", () => {
    const plan = tankPlan(P, [part("배터리 팩", -1, 1, -0.5, 0.5), part("조타대", 2, 3, 1.2, 2.4)], 1.4, 0.5);
    expect(plan.total).toBeCloseTo(compartmentVolume(P, -6, 6), 1);
    expect(plan.rooms.find((r) => r.name.includes("배터리"))!.hazard).toBe(true);
    expect(plan.equipment.map((e) => e.name)).toEqual(["배터리 팩"]); // 갑판 위 조타대는 빠짐
  });

  it("바깥 부품(튜브 방현재)은 갑판보다 낮아도 구획을 만들지 않는다", () => {
    const fender = { ...part("튜브 방현재", -6, 6, 0.2, 0.8), interior: false };
    const plan = tankPlan(P, [fender, part("배터리 팩", -1, 1, -0.5, 0.5)], 1.4, 0.5);
    expect(plan.equipment.map((e) => e.name)).toEqual(["배터리 팩"]);
    expect(plan.rooms.length).toBeGreaterThan(2);
  });

  it("갑판 위 수소 탱크는 여유를 둔 위험 구역이 되고, 들린 선체 높이는 빼서 그린다", () => {
    const lift = 1.5;
    expect(liftOf(P, 0.5)).toBe(0); // 갑판보다 낮으면 들리지 않은 것
    const deck = 1.1 * 1.25 + lift; // 이 선형의 가장 높은 갑판 + 들린 높이
    const plan = tankPlan(P, [part("수소 탱크", 0, 2, deck + 0.2, deck + 1.2)], deck, 0.5);
    expect(plan.lift).toBeCloseTo(lift, 1);
    expect(plan.zones).toHaveLength(1);
    expect(plan.zones[0].min[0]).toBeCloseTo(-HAZARD_MARGIN);
    expect(plan.zones[0].min[1]).toBeCloseTo(deck + 0.2 - lift - HAZARD_MARGIN, 1);
  });
});

describe("위험 구역과 겹치는 거주 구역 · 크레인", () => {
  const onDeck = (name: string, x0: number, x1: number): LabeledPart => ({ name, interior: false, min: [x0, 2, -1], max: [x1, 3, 1] });

  it("수소 탱크 바로 옆 승객석 · 크레인을 찾아낸다", () => {
    const found = hazardConflicts([onDeck("수소 탱크 (저장실)", 0, 2), onDeck("승객석", 2.2, 5), onDeck("갑판 크레인", -1.5, -0.3), onDeck("선수 방현재", 8, 9)]);
    expect(found).toEqual([{ zone: "수소 탱크 (저장실)", near: ["승객석", "갑판 크레인"] }]);
  });

  it("여유보다 멀리 떨어져 있으면 겹침 없음", () => {
    expect(hazardConflicts([onDeck("수소 탱크", 0, 2), onDeck("승객석", 2 + HAZARD_MARGIN + 0.1, 6)])).toEqual([]);
  });

  it("갑판 아래 구획 안의 배터리는 구획(격벽)으로 다루므로 여기서 세지 않는다", () => {
    const below: LabeledPart = { name: "배터리", interior: true, min: [0, -0.5, -1], max: [2, 0.5, 1] };
    expect(hazardConflicts([below, onDeck("승객석", 0, 2)])).toEqual([]);
  });
});
