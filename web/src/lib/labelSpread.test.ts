import { describe, expect, it } from "vitest";
import { spreadLabels } from "./labelSpread";

describe("spreadLabels", () => {
  it("안 겹치면 그대로", () => {
    expect(spreadLabels([{ x: 0, y: 0, w: 50, h: 20 }, { x: 100, y: 0, w: 50, h: 20 }])).toEqual([0, 0]);
  });

  it("겹치면 아래 이름표를 위 이름표 바로 아래로 내린다", () => {
    const dy = spreadLabels([{ x: 0, y: 0, w: 80, h: 20 }, { x: 40, y: 6, w: 80, h: 20 }], 4);
    expect(dy).toEqual([0, 18]); // 0 + 20 + 4 = 24 → 6 에서 18 만큼
  });

  it("입력 순서가 뒤바뀌어도 위쪽 것이 제자리", () => {
    const dy = spreadLabels([{ x: 40, y: 6, w: 80, h: 20 }, { x: 0, y: 0, w: 80, h: 20 }], 4);
    expect(dy).toEqual([18, 0]);
  });

  it("셋이 포개져도 서로 안 겹치게 차례로 내린다", () => {
    const boxes = [0, 2, 4].map((y) => ({ x: 0, y, w: 60, h: 20 }));
    const dy = spreadLabels(boxes, 4);
    const ys = boxes.map((b, i) => b.y + dy[i]);
    expect(ys).toEqual([0, 24, 48]);
  });

  it("옆으로 떨어져 있으면 높이가 같아도 밀지 않는다", () => {
    expect(spreadLabels([{ x: 0, y: 0, w: 40, h: 20 }, { x: 60, y: 5, w: 40, h: 20 }])).toEqual([0, 0]);
  });
});
