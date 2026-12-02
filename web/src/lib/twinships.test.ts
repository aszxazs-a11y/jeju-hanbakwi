import { describe, expect, it } from "vitest";
import { VESSELS } from "./scenes";
import { LOOKS, pointStride } from "./showroom";
import { TWINSHIPS_NOW } from "./twinships";

describe("트윈쉽스는 지금", () => {
  it("출처와 확인한 날짜가 있다", () => {
    expect(TWINSHIPS_NOW.source).toMatch(/^https:\/\//);
    expect(TWINSHIPS_NOW.checkedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
  it("카드가 가리키는 배 · 보기 방식이 실제로 있다", () => {
    const slugs = new Set(VESSELS.map((v) => v.slug));
    const looks = new Set<string>(LOOKS.map((l) => l.id));
    for (const y of TWINSHIPS_NOW.years) {
      for (const item of y.items) {
        if (item.action?.kind === "vessel") expect(slugs.has(item.action.slug)).toBe(true);
        if (item.action?.kind === "look") expect(looks.has(item.action.look)).toBe(true);
      }
    }
  });
});

describe("점 구름 점 개수", () => {
  it("꼭짓점이 많으면 건너뛰어 대략 상한 이하로", () => {
    expect(pointStride(1000)).toBe(1);
    expect(Math.ceil(200000 / pointStride(200000))).toBeLessThanOrEqual(60000);
  });
});
