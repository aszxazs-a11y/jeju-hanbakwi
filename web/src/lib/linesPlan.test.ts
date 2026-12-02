import { describe, expect, it } from "vitest";
import { heightAtHalfBreadth, linesLayout, linesPlan, offsetText, scaleHull } from "./linesPlan";
import { HULLS } from "./shipModels";
import type { HullParams } from "./hullForm";

const P: HullParams = { length: 12, beam: 4, freeboard: 1.1, draft: 0.6, sheer: 0.25 };

describe("선도 숫자", () => {
  const lines = linesPlan(P);

  it("스테이션은 선미(AP, 0)부터 선수(FP, 10)까지 11개", () => {
    expect(lines.stations).toHaveLength(11);
    expect(lines.stations[0].x).toBeCloseTo(-6);
    expect(lines.stations[10].x).toBeCloseTo(6);
  });

  it("수선 중 하나가 설계 수선(DWL)이고 높이가 흘수와 같다, 모든 수선은 갑판 아래", () => {
    const dwl = lines.waterlines.filter((w) => w.dwl);
    expect(dwl).toHaveLength(1);
    expect(dwl[0].h).toBeCloseTo(0.6);
    for (const w of lines.waterlines) expect(w.h).toBeLessThan(lines.depth);
  });

  it("버톡선은 중심선과 가장 넓은 반폭 사이에 있고, 바깥으로 갈수록 높아진다(V 자 바닥)", () => {
    expect(lines.buttocks.length).toBeGreaterThan(1);
    for (const b of lines.buttocks) {
      expect(b.z).toBeGreaterThan(0);
      expect(b.z).toBeLessThan(lines.maxHalf);
    }
    const mid = (c: [number, number][]) => c.reduce((best, p) => (Math.abs(p[0]) < Math.abs(best[0]) ? p : best))[1];
    expect(mid(lines.btCurves[1])).toBeGreaterThan(mid(lines.btCurves[0]));
  });

  it("버톡선은 뱃머리 쪽에서 현측(갑판 높이)까지 올라가 끝난다", () => {
    const sheerAt = (x: number) => {
      const i = lines.outline.findIndex(([ox]) => ox >= x);
      return lines.outline[Math.max(0, i)][1];
    };
    for (const c of lines.btCurves) {
      const [x, h] = c[c.length - 1];
      expect(x).toBeGreaterThan(0);
      expect(h).toBeCloseTo(sheerAt(x), 1);
    }
  });

  it("오프셋 표: 가운데 용골은 기준선(0), 현측은 뱃머리가 더 높고, 설계 수선 반폭은 가장 넓은 반폭보다 작다", () => {
    const row = (label: string) => lines.offsets.find((r) => r.label.startsWith(label))!.values;
    expect(row("용골")[5]).toBeCloseTo(0);
    expect(row("현측")[10]!).toBeGreaterThan(row("현측")[5]!);
    const dwl = row("DWL")[5]!;
    expect(dwl).toBeGreaterThan(0);
    expect(dwl).toBeLessThanOrEqual(lines.maxHalf);
    expect(lines.offsets.every((r) => r.values.length === 11)).toBe(true);
  });

  it("뱃머리 끝에서 용골이 올라와 낮은 수선은 선체 밖(값 없음)", () => {
    const wl1 = lines.offsets.find((r) => r.label.startsWith("WL1"))!.values;
    expect(wl1[10]).toBeNull();
    expect(offsetText(wl1[10])).toBe("—");
    expect(offsetText(1.2345)).toBe("1235");
  });

  it("단면(정면 선도)은 스테이션마다 하나, 용골(중심선)에서 시작한다", () => {
    expect(lines.sections).toHaveLength(11);
    for (const sec of lines.sections) expect(sec[0][0]).toBe(0);
  });

  it("단면에서 반폭으로 높이를 찾는다, 닿지 않으면 null", () => {
    const sec: [number, number][] = [[0, 0], [1, 1], [2, 1.5]];
    expect(heightAtHalfBreadth(sec, 0.5)).toBeCloseTo(0.5);
    expect(heightAtHalfBreadth(sec, 1.5)).toBeCloseTo(1.25);
    expect(heightAtHalfBreadth(sec, 3)).toBeNull();
  });

  it("선형을 2배로 키우면 오프셋도 2배", () => {
    const big = linesPlan(scaleHull(P, 2));
    expect(big.offsets[2].values[5]!).toBeCloseTo(lines.offsets[2].values[5]! * 2);
    expect(big.length).toBe(24);
  });
});

describe("배 5척 선도", () => {
  it("모든 배에서 숫자가 유한하고 설계 수선이 있다(원형 부유체 포함)", () => {
    const slugs = ["haenyeo_support", "floating_shelter", "debris_drone", "wind_ctv", "electric_yacht"] as const;
    for (const slug of slugs) {
      const l = linesPlan(HULLS[slug]);
      expect(l.waterlines.some((w) => w.dwl)).toBe(true);
      for (const r of l.offsets) for (const v of r.values) if (v !== null) expect(Number.isFinite(v)).toBe(true);
    }
  });
});

describe("선도 시트 배치", () => {
  it("세 그림과 표가 화면 안에 겹치지 않게 들어간다", () => {
    const l = linesPlan(P);
    const lay = linesLayout(1150, 720, l, 190);
    expect(lay.body.x).toBeGreaterThan(lay.profile.x + lay.profile.w);
    expect(lay.body.x + lay.body.w).toBeLessThanOrEqual(1150 - 250);
    expect(lay.plan.y).toBeGreaterThan(lay.profile.y + lay.profile.h);
    expect(lay.plan.y + lay.plan.h).toBeLessThan(lay.table.y);
    expect(lay.plan.w).toBeCloseTo(lay.profile.w);
  });

  it("가는 쌍동선 한쪽 선체는 정면 선도를 크게(축척 따로) 그리되 표와 표제란 칸을 넘지 않는다", () => {
    const l = linesPlan(HULLS.wind_ctv);
    const lay = linesLayout(1150, 650, l, 190);
    expect(lay.bodyS).toBeGreaterThan(lay.s * 1.3);
    expect(lay.bodyS).toBeLessThanOrEqual(lay.s * 4);
    expect(lay.body.x + lay.body.w).toBeLessThanOrEqual(1150 - 250);
    expect(lay.body.y + lay.body.h).toBeLessThan(lay.table.y);
  });
});
