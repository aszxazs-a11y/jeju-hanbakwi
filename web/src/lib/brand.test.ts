import { describe, expect, it } from "vitest";
import { BRAND, FLOW_STEPS } from "./brand";

// 문구를 고치다 실수로 비우거나 단계를 겹치게 넣는 일을 막습니다.
describe("brand", () => {
  it("서비스 이름 · 인사 · 학습용 표시가 비어 있지 않다", () => {
    expect(BRAND.name.trim()).not.toBe("");
    expect(BRAND.greeting.trim()).not.toBe("");
    expect(BRAND.learningNote).toContain("학습용");
  });

  it("등록 단계는 다섯 개이고 이름이 겹치지 않는다", () => {
    expect(FLOW_STEPS).toHaveLength(5);
    expect(new Set(FLOW_STEPS.map((s) => s.title)).size).toBe(FLOW_STEPS.length);
  });
});
