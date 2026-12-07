// 홈 "트윈쉽스는 지금": 서버 카드를 연도별로 묶기 · 서버에 닿지 못할 때의 처음 카드
import { describe, expect, it } from "vitest";
import { FALLBACK_NOW, groupByYear, type NowEntry } from "./twinships";

const entry = (id: number, year: string): NowEntry => ({
  id, year, tag: "T", title: `#${id}`, body: "b", link: { href: "https://a.b", kind: "official", label: "l" }, video: null,
});

describe("groupByYear", () => {
  it("오래된 해부터, 한 해 안에서는 받은 순서대로 묶고 이름표를 붙인다", () => {
    const years = groupByYear([entry(1, "2026"), entry(2, "2025"), entry(7, "2026")]);
    expect(years.map((y) => y.year)).toEqual(["2025", "2026"]);
    expect(years[1].items.map((i) => i.id)).toEqual([1, 7]);
    expect(years[0].label).toBe("기반을 쌓은 해");
  });

  it("이름표가 없는 새 해도 보인다", () => {
    expect(groupByYear([entry(1, "2027")])).toEqual([{ year: "2027", label: "", items: [entry(1, "2027")] }]);
  });

  it("처음 카드는 DB 와 같은 번호 1~6, 2025 세 장 · 2026 세 장", () => {
    expect(FALLBACK_NOW.map((n) => n.id)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(groupByYear(FALLBACK_NOW).map((y) => y.items.length)).toEqual([3, 3]);
    expect(FALLBACK_NOW[0].video).toBeNull();
    expect(FALLBACK_NOW[2].video?.kind).toBe("video");
  });
});
