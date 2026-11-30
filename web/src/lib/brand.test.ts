import { describe, expect, it } from "vitest";
import { BRAND, THEMES } from "./brand";

// 문구를 고치다 실수로 비우거나 칩을 겹치게 넣는 일을 막습니다.
describe("brand", () => {
  it("서비스 이름과 인사 문구가 비어 있지 않다", () => {
    expect(BRAND.name.trim()).not.toBe("");
    expect(BRAND.greeting.trim()).not.toBe("");
  });

  it("테마 칩은 여섯 개이고 겹치지 않는다", () => {
    expect(THEMES).toHaveLength(6);
    expect(new Set(THEMES).size).toBe(THEMES.length);
  });
});
