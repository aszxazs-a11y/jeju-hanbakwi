import { describe, expect, it } from "vitest";
import { TWINSHIPS_NOW } from "./twinships";

const items = TWINSHIPS_NOW.years.flatMap((y) => y.items);

describe("트윈쉽스는 지금", () => {
  it("출처와 확인한 날짜가 있다", () => {
    expect(TWINSHIPS_NOW.source).toMatch(/^https:\/\//);
    expect(TWINSHIPS_NOW.checkedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
  it("카드마다 새 창으로 열 https 자료가 있고, 이름표가 비어 있지 않다", () => {
    for (const item of items) {
      expect(item.link.href).toMatch(/^https:\/\//);
      expect(item.link.label.length).toBeGreaterThan(0);
    }
  });
  it("공식 자료는 트윈쉽스 홈페이지의 제목 위치(#…-title)로 바로 간다", () => {
    for (const { link } of items) {
      if (link.kind === "official") expect(link.href).toMatch(/^https:\/\/www\.twinships\.co\.kr\/#[a-z]+-title$/);
    }
  });
  it("기사가 최소 한 건은 있다", () => {
    expect(items.some((i) => i.link.kind === "news")).toBe(true);
  });
});
