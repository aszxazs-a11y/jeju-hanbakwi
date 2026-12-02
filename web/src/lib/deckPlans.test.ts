import { describe, expect, it } from "vitest";
import { DECK_CUT, deckLevels, numberParts, partLevel } from "./deckPlans";
import type { LabeledPart } from "./shipScene";

const part = (name: string, y0: number, y1: number, x = 0, interior = y1 < 1.1): LabeledPart => ({ name, interior, min: [x - 0.5, y0, -0.5], max: [x + 0.5, y1, 0.5] });

describe("갑판별 평면도", () => {
  const deck = 1.1;

  it("층은 지붕 → 주갑판 → 갑판 아래 순, 주갑판은 갑판 위 1.2m 에서 자른다", () => {
    const lv = deckLevels(deck);
    expect(lv.map((l) => l.id)).toEqual(["roof", "main", "below"]);
    expect(lv[1].cut).toBeCloseTo(deck + DECK_CUT);
    expect(lv[2].cut!).toBeLessThan(deck);
    expect(lv[0].cut).toBeUndefined();
  });

  it("부품 높이로 층을 정한다", () => {
    expect(partLevel(part("배터리 팩", 0, 0.8), deck)).toBe("below");
    expect(partLevel(part("조타대", 1.1, 2.3), deck)).toBe("main");
    expect(partLevel(part("태양광 지붕", 3.0, 3.1), deck)).toBe("roof");
    expect(partLevel(part("선수 방현재", 0.2, 0.9, 5, false), deck)).toBe("main"); // 바깥 부품은 낮아도 주갑판 평면
  });

  it("번호는 위층부터, 같은 층에서는 선수 쪽부터", () => {
    const n = numberParts([part("배터리", 0, 0.8, -2), part("좌석 뒤", 1.1, 2, -3), part("좌석 앞", 1.1, 2, 3), part("지붕", 3, 3.1)], deck);
    expect(n.map((p) => p.name)).toEqual(["지붕", "좌석 앞", "좌석 뒤", "배터리"]);
    expect(n.map((p) => p.n)).toEqual([1, 2, 3, 4]);
  });
});
