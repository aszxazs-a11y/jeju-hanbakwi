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
  it("영상은 카드의 두 번째 링크로만, 유튜브 영상 주소로 간다", () => {
    expect(items.some((i) => i.link.kind === "video")).toBe(false); // 카드 자체 링크는 기사 · 공식 자료
    const videos = items.flatMap((i) => (i.video ? [i.video] : []));
    expect(videos.length).toBeGreaterThan(0);
    for (const v of videos) {
      expect(v.kind).toBe("video");
      expect(v.href).toMatch(/^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/);
      expect(v.label).toContain("트윈쉽스 유튜브");
    }
  });
  it("기사가 최소 한 건은 있다", () => {
    expect(items.some((i) => i.link.kind === "news")).toBe(true);
  });
});
