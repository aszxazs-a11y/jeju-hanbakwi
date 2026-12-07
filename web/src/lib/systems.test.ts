import { describe, expect, it } from "vitest";
import { sldLayout, SYSTEMS, systemOf } from "./systems";

describe("추진 · 전기 계통도", () => {
  const slugs = ["haenyeo_support", "floating_shelter", "debris_drone", "wind_ctv", "electric_yacht"];

  it("배 5척 모두 계통이 있고, 전기를 만드는 쪽 · 배터리 · 쓰는 쪽이 비어 있지 않다", () => {
    for (const slug of slugs) {
      const s = SYSTEMS[slug];
      expect(s.sources.length).toBeGreaterThan(0);
      expect(s.storage.some((n) => n.sym === "battery")).toBe(true);
      expect(s.loads.length).toBeGreaterThan(0);
      for (const chain of [...s.sources, ...s.loads]) expect(chain.length).toBeGreaterThan(0);
    }
  });

  it("추진하는 배는 인버터 → 모터 → 추진기 순, 계류식 쉼터는 추진 계통이 없다", () => {
    for (const slug of slugs) {
      const drive = SYSTEMS[slug].loads.find((c) => c.some((n) => n.sym === "prop"));
      if (slug === "floating_shelter") expect(drive).toBeUndefined();
      else expect(drive!.map((n) => n.sym)).toEqual(["inv", "motor", "prop"]);
    }
  });

  it("수소 배는 탱크 → 감압 밸브 → 연료전지 순", () => {
    for (const slug of ["debris_drone", "wind_ctv"]) {
      const h2 = SYSTEMS[slug].sources.find((c) => c[0].sym === "h2")!;
      expect(h2.map((n) => n.sym).slice(0, 3)).toEqual(["h2", "valve", "fc"]);
    }
  });

  it("정격 숫자(kW · V · Ah)를 지어내지 않는다", () => {
    for (const slug of slugs) {
      const text = JSON.stringify(SYSTEMS[slug]);
      expect(text).not.toMatch(/\d+\s*(kW|kWh|V|Ah|A)\b/);
    }
  });

  it("모든 배: 주 배터리 옆에 보호 장치(BMS · 주 차단기), 주 계통과 따로 둔 비상 배터리", () => {
    for (const slug of [...slugs, "unknown"]) {
      const sys = systemOf(slug);
      expect(sys.storage.map((n) => n.sym)).toEqual(["battery", "bms"]);
      const emergency = sys.loads.find((c) => c.some((n) => n.sym === "battery"));
      expect(emergency, slug).toBeDefined();
      expect(emergency![emergency!.length - 1].sym).toBe("load");
    }
  });

  it("모르는 배는 기본 배터리 전기 추진", () => {
    expect(systemOf("unknown").storage[0].sym).toBe("battery");
  });

  it("배치: 왼쪽 장비는 모선 왼쪽, 오른쪽 장비는 모선 오른쪽, 모두 영역 안", () => {
    const area = { x: 0, y: 0, w: 900, h: 500 };
    for (const slug of slugs) {
      const lay = sldLayout(SYSTEMS[slug], area);
      for (const n of lay.nodes) {
        if (n.side === "L") expect(n.x).toBeLessThan(lay.busX);
        else expect(n.x).toBeGreaterThan(lay.busX);
        expect(n.x).toBeGreaterThan(0);
        expect(n.x).toBeLessThan(900);
        expect(n.y).toBeGreaterThan(0);
        expect(n.y).toBeLessThan(500);
      }
    }
  });
});
