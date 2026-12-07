import { describe, expect, it } from "vitest";
import { EDGE, clampPoint, movedEnough, panelPlacement, panelSize, parsePoint, parseView } from "./chatPosition";

const view = { width: 1280, height: 720 };
const ball = { width: 56, height: 56 };

describe("clampPoint", () => {
  it("화면 안이면 그대로", () => {
    expect(clampPoint({ x: 300, y: 200 }, ball, view)).toEqual({ x: 300, y: 200 });
  });

  it("화면 밖으로 끌면 가장자리 틈까지만", () => {
    expect(clampPoint({ x: -50, y: 9999 }, ball, view)).toEqual({ x: EDGE, y: 720 - 56 - EDGE });
    expect(clampPoint({ x: 9999, y: -1 }, ball, view)).toEqual({ x: 1280 - 56 - EDGE, y: EDGE });
  });

  it("창이 물건보다 작으면 왼쪽 · 위에 붙임(음수로 나가지 않음)", () => {
    expect(clampPoint({ x: 100, y: 100 }, { width: 500, height: 500 }, { width: 300, height: 300 })).toEqual({ x: EDGE, y: EDGE });
  });

  it("소수점은 반올림", () => {
    expect(clampPoint({ x: 10.6, y: 20.4 }, ball, view)).toEqual({ x: 11, y: 20 });
  });
});

describe("movedEnough", () => {
  it("살짝 떨린 것은 누르기, 충분히 움직이면 끌기", () => {
    expect(movedEnough({ x: 0, y: 0 }, { x: 3, y: 3 })).toBe(false);
    expect(movedEnough({ x: 0, y: 0 }, { x: 6, y: 0 })).toBe(true);
  });
});

describe("panelPlacement", () => {
  const panel = { width: 380, height: 500 };

  it("오른쪽 아래 동그라미 → 위로 열고 오른쪽 끝을 맞춤", () => {
    expect(panelPlacement({ x: 1200, y: 640, ...ball }, panel, view)).toEqual({ x: 1200 + 56 - 380, y: 640 - 12 - 500 });
  });

  it("왼쪽 위 동그라미 → 아래로 열고 왼쪽 끝을 맞춤", () => {
    expect(panelPlacement({ x: 40, y: 30, ...ball }, panel, view)).toEqual({ x: 40, y: 30 + 56 + 12 });
  });

  it("자리가 모자라면 화면 안으로 끌어당김", () => {
    const p = panelPlacement({ x: 600, y: 300, ...ball }, panel, view); // 가운데쯤 위 → 아래로 열면 넘침
    expect(p.y + panel.height).toBeLessThanOrEqual(720 - EDGE);
    expect(p.x).toBeGreaterThanOrEqual(EDGE);
  });
});

describe("panelSize", () => {
  it("CSS 와 같은 크기, 작은 창에서는 줄어듦", () => {
    expect(panelSize(view)).toEqual({ width: 380, height: 560 });
    expect(panelSize({ width: 390, height: 600 })).toEqual({ width: 374, height: 472 });
  });
});

describe("parsePoint", () => {
  it("저장한 글을 위치로", () => {
    expect(parsePoint('{"x":12,"y":34}')).toEqual({ x: 12, y: 34 });
  });

  it("없거나 망가진 값은 처음 자리(null)", () => {
    for (const raw of [null, "", "abc", "null", "[1,2]", '{"x":"1","y":2}', '{"x":1}']) {
      expect(parsePoint(raw)).toBeNull();
    }
  });
});

describe("parseView", () => {
  it("'가로x세로' 글을 크기로, 서버에서 그릴 때(빈 글)는 null", () => {
    expect(parseView("1280x720")).toEqual(view);
    expect(parseView("")).toBeNull();
  });
});
