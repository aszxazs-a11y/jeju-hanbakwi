import { describe, expect, it } from "vitest";
import type { YachtChoice } from "./yacht";
import { layoutZones } from "./yachtLayout";
import { gunwaleHalf, PLAN_BOUNDS, roomRect, yachtPlans, type Prim } from "./yachtPlan";

const base: YachtChoice = { upper: "covered", seating: "theater", boarding: "side", charge: "port" };
const other: YachtChoice = { upper: "open", seating: "table", boarding: "stern", charge: "ship" };
const texts = (prims: Prim[]) => prims.flatMap((p) => (p.t === "text" ? [p.text] : []));
const sheet = (c: YachtChoice, id: "upper" | "main" | "lower") => texts(yachtPlans(c).find((p) => p.id === id)!.prims);

describe("전기 레저관광선 배치도(GA)", () => {
  it("위층 · 주갑판 · 선체 평면 세 장", () => {
    expect(yachtPlans(base).map((p) => p.id)).toEqual(["upper", "main", "lower"]);
  });

  it("위층: 조타실 · 전망 갑판 · 구명뗏목, 지붕은 고를 때만 점선으로", () => {
    expect(sheet(base, "upper")).toEqual(expect.arrayContaining(["조타실", "전망 갑판", "구명뗏목", "태양광 지붕(점선)"]));
    expect(sheet(other, "upper")).not.toContain("태양광 지붕(점선)");
  });

  it("주갑판: 고른 좌석 · 승하선 · 충전구가 그대로 그려짐", () => {
    expect(sheet(base, "main")).toEqual(expect.arrayContaining(["객실 · 극장식 좌석", "화장실", "승하선 · 대기 갑판", "승하선문", "건널판", "UP 위층", "충전구 · 항만 충전"]));
    const o = sheet(other, "main");
    expect(o).toEqual(expect.arrayContaining(["객실 · 테이블 좌석", "선미 승하선 발판", "충전구 · 선박 간 충전"]));
    expect(o).not.toContain("승하선문");
  });

  it("개인 요트 기호(침대 · 선베드 · 텐더 · 수영 발판 · 주방)는 어느 장에도 없음", () => {
    for (const c of [base, other]) {
      const all = yachtPlans(c).flatMap((p) => texts(p.prims)).join(" ");
      expect(all).not.toMatch(/침대|선베드|텐더|수영|주방|살롱|콕핏|플라이브리지/);
    }
  });

  it("선체 칸은 선체 갑판 가장자리 안에 들어가고, 선체 평면에 기계 공간 이름이 모두 나옴", () => {
    for (const z of layoutZones(base).filter((x) => x.min[1] < 0)) {
      const r = roomRect(z);
      const zc = (r.z0 + r.z1) / 2;
      for (const x of [r.x0 + 0.05, r.x1 - 0.05]) expect(r.z1 - zc).toBeLessThanOrEqual(gunwaleHalf(x) + 1e-9);
    }
    expect(sheet(base, "lower")).toEqual(expect.arrayContaining(["전동기실", "배터리실", "구명설비 · 예비품", "오수 탱크", "앞 수밀 구획"]));
  });

  it("모든 점이 그림 범위 안", () => {
    for (const c of [base, other]) {
      for (const plan of yachtPlans(c)) {
        for (const p of plan.prims) {
          const pts = p.t === "poly" ? p.pts : [[p.x, p.z]];
          for (const [x, z] of pts) {
            expect(x).toBeGreaterThanOrEqual(PLAN_BOUNDS.x0);
            expect(x).toBeLessThanOrEqual(PLAN_BOUNDS.x1);
            expect(z).toBeGreaterThanOrEqual(PLAN_BOUNDS.z0);
            expect(z).toBeLessThanOrEqual(PLAN_BOUNDS.z1);
          }
        }
      }
    }
  });
});
