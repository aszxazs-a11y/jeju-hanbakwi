import { describe, expect, it, vi } from "vitest";
import { allowTouchScroll, letPageScroll, wantsZoom } from "./orbitScroll";

/** addEventListener 로 받은 휠 처리기를 꺼내 직접 불러 보는 가짜 캔버스 */
function fakeCanvas() {
  let handler: ((e: Event) => void) | null = null;
  return {
    addEventListener: vi.fn((_: string, h: (e: Event) => void) => {
      handler = h;
    }),
    removeEventListener: vi.fn(),
    wheel(keys: { ctrlKey?: boolean; metaKey?: boolean }) {
      const e = { ctrlKey: false, metaKey: false, ...keys, stopImmediatePropagation: vi.fn(), preventDefault: vi.fn() };
      handler?.(e as unknown as Event);
      return e;
    },
  };
}

describe("wantsZoom", () => {
  it("Ctrl 이나 ⌘ 를 누른 휠만 확대", () => {
    expect(wantsZoom({ ctrlKey: false, metaKey: false })).toBe(false);
    expect(wantsZoom({ ctrlKey: true, metaKey: false })).toBe(true);
    expect(wantsZoom({ ctrlKey: false, metaKey: true })).toBe(true);
  });
});

describe("letPageScroll", () => {
  it("그냥 휠은 3D 조작에 닿기 전에 멈추고(페이지 스크롤은 막지 않음) 안내를 부른다", () => {
    const canvas = fakeCanvas();
    const onPlain = vi.fn();
    letPageScroll(canvas as never, onPlain);
    const e = canvas.wheel({});
    expect(e.stopImmediatePropagation).toHaveBeenCalledOnce();
    expect(e.preventDefault).not.toHaveBeenCalled();
    expect(onPlain).toHaveBeenCalledOnce();
  });

  it("Ctrl + 휠은 그대로 3D 조작(확대)으로 넘긴다", () => {
    const canvas = fakeCanvas();
    const onPlain = vi.fn();
    letPageScroll(canvas as never, onPlain);
    const e = canvas.wheel({ ctrlKey: true });
    expect(e.stopImmediatePropagation).not.toHaveBeenCalled();
    expect(onPlain).not.toHaveBeenCalled();
  });

  it("먼저 잡는 쪽(capture)으로 달고, 돌려준 함수로 뗀다", () => {
    const canvas = fakeCanvas();
    const off = letPageScroll(canvas as never);
    expect(canvas.addEventListener).toHaveBeenCalledWith("wheel", expect.any(Function), { capture: true, passive: true });
    off();
    expect(canvas.removeEventListener).toHaveBeenCalledWith("wheel", expect.any(Function), { capture: true });
  });
});

describe("allowTouchScroll", () => {
  it("한 손가락 세로 끌기를 페이지 스크롤로", () => {
    const canvas = { style: { touchAction: "none" } };
    allowTouchScroll(canvas);
    expect(canvas.style.touchAction).toBe("pan-y");
  });
});
