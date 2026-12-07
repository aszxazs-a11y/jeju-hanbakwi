import { describe, expect, it } from "vitest";
import type { HullParams } from "./hullForm";
import { hydrostaticsAt } from "./hydrostatics";
import { HULLS } from "./shipModels";
import { clipBelow, polygonCentroid, stability } from "./stability";

const P: HullParams = { length: 12, beam: 4, freeboard: 1.1, draft: 0.6, sheer: 0.25 };
const BOX: [number, number][] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];

describe("다각형 계산", () => {
  it("정사각형 넓이 4, 중심 (0,0)", () => {
    const g = polygonCentroid(BOX);
    expect(g.area).toBeCloseTo(4);
    expect(g.z).toBeCloseTo(0);
    expect(g.y).toBeCloseTo(0);
  });

  it("수평 수선으로 자르면 아래 절반", () => {
    const g = polygonCentroid(clipBelow(BOX, 0, 0));
    expect(g.area).toBeCloseTo(2);
    expect(g.y).toBeCloseTo(-0.5);
  });

  it("기울인 수선으로 잘라도 가운데를 지나면 넓이는 절반, 중심은 가라앉는 쪽(+z)으로 옮겨 간다", () => {
    const g = polygonCentroid(clipBelow(BOX, 0, Math.tan(Math.PI / 6)));
    expect(g.area).toBeCloseTo(2);
    expect(g.z).toBeGreaterThan(0.05);
  });
});

describe("복원정 곡선", () => {
  const st = stability(P);

  it("기울여도 잠긴 부피(배수량)는 그대로 — 설계 흘수의 배수 용적과 같다", () => {
    expect(st.displacementVolume).toBeCloseTo(hydrostaticsAt(P, P.draft, 40).volume, 1);
  });

  it("똑바로 서 있으면 GZ = 0", () => {
    expect(st.curve[0]).toEqual({ deg: 0, gz: expect.closeTo(0, 6) });
  });

  it("작은 기울기에서는 GZ ≈ GM × sin(기울기) (정수력의 KMt 와 맞아야 함)", () => {
    const gz5 = st.curve.find((r) => r.deg === 5)!.gz;
    expect(gz5 / (st.gm * Math.sin((5 * Math.PI) / 180))).toBeGreaterThan(0.9);
    expect(gz5 / (st.gm * Math.sin((5 * Math.PI) / 180))).toBeLessThan(1.1);
  });

  it("무게 중심을 올리면(KG 큼) GM 과 GZ 가 줄어든다", () => {
    const high = stability(P, 0.9);
    expect(high.gm).toBeLessThan(st.gm);
    expect(high.curve[4].gz).toBeLessThan(st.curve[4].gz);
  });

  it("GZ 는 올라갔다가 내려가고, 갑판 끝이 잠기는 기울기를 찾는다", () => {
    expect(st.maxGz).toBeGreaterThan(0);
    expect(st.maxDeg).toBeGreaterThan(5);
    expect(st.area30).toBeGreaterThan(0);
    expect(st.deckDeg).not.toBeNull();
    expect(st.deckDeg!).toBeGreaterThan(5);
    expect(st.deckDeg!).toBeLessThan(60);
  });

  it("쌍동선은 같은 KG 비율에서 초기 복원성(GM)이 훨씬 크다", () => {
    const cat = stability(HULLS.wind_ctv as HullParams);
    expect(cat.gm).toBeGreaterThan(st.gm * 2);
  });

  it("배 다섯 척 모두 숫자가 나온다(NaN 없음)", () => {
    for (const p of Object.values(HULLS) as HullParams[]) {
      if (typeof p !== "object") continue;
      const s = stability(p);
      for (const r of s.curve) expect(Number.isFinite(r.gz)).toBe(true);
      expect(Number.isFinite(s.gm)).toBe(true);
    }
  });
});
