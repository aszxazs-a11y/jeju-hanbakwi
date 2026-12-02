import { describe, expect, it } from "vitest";
import { VESSELS } from "./scenes";
import { TWINSHIPS_NOW } from "./twinships";

describe("트윈쉽스는 지금", () => {
  it("출처와 확인한 날짜가 있다", () => {
    expect(TWINSHIPS_NOW.source).toMatch(/^https:\/\//);
    expect(TWINSHIPS_NOW.checkedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
  it("카드가 가리키는 배가 실제로 있다", () => {
    const slugs = new Set(VESSELS.map((v) => v.slug));
    for (const y of TWINSHIPS_NOW.years) {
      for (const item of y.items) {
        if (item.action) expect(slugs.has(item.action.slug)).toBe(true);
      }
    }
  });
});
