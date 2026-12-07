import { describe, expect, it } from "vitest";
import { halfSectionArea, hydrostaticCurve, hydrostaticsAt, hydrostaticTable, SEAWATER, waterlineLength } from "./hydrostatics";
import type { HullParams } from "./hullForm";
import { scaleHull } from "./linesPlan";
import { HULLS } from "./shipModels";

const P: HullParams = { length: 12, beam: 4, freeboard: 1.1, draft: 0.6, sheer: 0.25 };

describe("단면 넓이", () => {
  it("사각 단면(반폭 1, 높이 2)을 높이 1에서 자르면 한쪽 넓이 1, 중심 높이 0.5", () => {
    const r = halfSectionArea([[0, 0], [1, 0], [1, 2]], 1);
    expect(r.area).toBeCloseTo(1);
    expect(r.ybar).toBeCloseTo(0.5);
  });
  it("물높이가 용골보다 낮으면 넓이 0", () => {
    expect(halfSectionArea([[0, 0], [1, 1]], -0.5).area).toBe(0);
  });
});

describe("정수력 값", () => {
  const d = hydrostaticsAt(P, 0.6);

  it("배수량 = 배수 용적 × 바닷물 밀도, 매 cm 배수톤 = 수선면적 × 밀도 / 100", () => {
    expect(d.displacement).toBeCloseTo(d.volume * SEAWATER);
    expect(d.tpc).toBeCloseTo((d.awp * SEAWATER) / 100);
  });

  it("방형 계수 · 수선면 계수는 0~1, V 자 바닥이라 방형 계수가 수선면 계수보다 작다", () => {
    expect(d.cb).toBeGreaterThan(0.2);
    expect(d.cb).toBeLessThan(d.cw);
    expect(d.cw).toBeLessThan(1);
  });

  it("부력 중심은 물속(흘수보다 낮고), 메타센터는 그보다 높다", () => {
    expect(d.kb).toBeGreaterThan(0);
    expect(d.kb).toBeLessThan(0.6);
    expect(d.kmt).toBeGreaterThan(d.kb);
  });

  it("흘수가 깊을수록 배수량이 커진다", () => {
    const rows = hydrostaticTable(P);
    for (let i = 1; i < rows.length; i++) expect(rows[i].displacement).toBeGreaterThan(rows[i - 1].displacement);
    expect(rows.filter((r) => r.dwl)).toHaveLength(1);
    expect(rows.find((r) => r.dwl)!.draft).toBeCloseTo(0.6);
  });

  it("곡선용 값은 표보다 촘촘하고, 같은 흘수에서 표와 값이 거의 같다", () => {
    const curve = hydrostaticCurve(P);
    expect(curve.length).toBeGreaterThan(hydrostaticTable(P).length * 2);
    const at = curve.find((c) => Math.abs(c.draft - 0.6) < 1e-9)!;
    expect(at.displacement).toBeCloseTo(d.displacement, 1);
  });

  it("배를 2배로 키우면 배수량은 8배(길이 · 폭 · 높이 세 방향)", () => {
    const big = hydrostaticsAt(scaleHull(P, 2), 1.2);
    expect(big.volume / d.volume).toBeCloseTo(8, 1);
  });

  it("쌍동선은 배수량이 한 선체의 2배이고, 선체 간격 덕에 가로 메타센터가 훨씬 높다", () => {
    const one = hydrostaticsAt({ ...HULLS.wind_ctv, spacing: undefined }, 0.8);
    const cat = hydrostaticsAt(HULLS.wind_ctv, 0.8);
    expect(cat.volume).toBeCloseTo(one.volume * 2);
    expect(cat.kmt).toBeGreaterThan(one.kmt * 3);
  });
});

describe("배 5척 정수력 표", () => {
  it("모든 배에서 값이 유한하고 설계 수선이 있다", () => {
    for (const slug of ["haenyeo_support", "floating_shelter", "debris_drone", "wind_ctv", "electric_yacht"] as const) {
      const rows = hydrostaticTable(HULLS[slug]);
      expect(rows.some((r) => r.dwl)).toBe(true);
      for (const r of rows) for (const v of Object.values(r)) if (typeof v === "number") expect(Number.isFinite(v)).toBe(true);
    }
  });
});

describe("수선 길이", () => {
  it("스테이션 사이에서 끝나는 수선을 기울기로 이어 찾는다", () => {
    // 반폭이 x=0.5 에서 0 이 되는 직선: 젖은 스테이션은 1 · 2 · 3 뿐이지만 수선은 0.5 부터
    const xs = [0, 1, 2, 3, 4];
    const b = [0, 0.5, 1.5, 0.5, 0];
    expect(waterlineLength(xs, b)).toBeCloseTo(3.5 - 0.5);
  });

  it("방형 계수 곡선이 톱니처럼 흔들리지 않는다(이웃 값끼리 크게 튀지 않음)", () => {
    const cb = hydrostaticCurve(P).map((r) => r.cb);
    for (let i = 2; i < cb.length; i++) {
      // 앞 구간에서 오르다가 다음 구간에서 떨어지는 '꺾임'의 크기가 작아야 함
      const zig = Math.abs(cb[i] - cb[i - 1] - (cb[i - 1] - cb[i - 2]));
      expect(zig).toBeLessThan(0.02);
    }
  });
});
