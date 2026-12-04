import { describe, expect, it } from "vitest";
import { layoutZones } from "./yachtLayout";
import { bedFor, gunwaleHalf, PLAN_BOUNDS, roomRect, yachtPlans, type Prim } from "./yachtPlan";

const base = { cabins: "four", galley: "up", energy: "solar", stern: "swim" } as const;
const texts = (prims: Prim[]) => prims.flatMap((p) => (p.t === "text" ? [p.text] : []));
const hullRooms = (c: typeof base | { cabins: "owner3" | "fourcrew"; galley: "up" | "down"; energy: "solar" | "generator"; stern: "swim" }) =>
  layoutZones(c).filter((z) => z.min[1] < 0);

describe("요트 배치도(GA)", () => {
  it("주갑판 · 선체 평면 두 장", () => {
    expect(yachtPlans(base).map((p) => p.id)).toEqual(["main", "lower"]);
  });

  it("선체 방 칸은 선체 갑판 가장자리 안에 들어감", () => {
    for (const c of [base, { ...base, cabins: "owner3", galley: "down", energy: "generator" }, { ...base, cabins: "fourcrew" }] as const) {
      for (const z of hullRooms(c)) {
        const r = roomRect(z);
        for (const x of [r.x0 + 0.05, r.x1 - 0.05]) {
          const zc = (r.z0 + r.z1) / 2;
          expect(r.z1 - zc).toBeLessThanOrEqual(gunwaleHalf(x) + 1e-9);
        }
        expect(r.z1).toBeGreaterThan(r.z0);
      }
    }
  });

  it("객실마다 침대 하나, 침대는 방 안에 들어가고 옆에 통로(0.4m 이상)", () => {
    for (const c of [base, { ...base, cabins: "owner3" }] as const) {
      const cabins = hullRooms(c).filter((z) => z.kind === "owner" || z.kind === "guest");
      expect(cabins.length).toBeGreaterThan(0);
      for (const z of cabins) {
        const r = roomRect(z);
        const b = bedFor(r);
        expect(b.x0).toBeGreaterThanOrEqual(r.x0);
        expect(b.x1).toBeLessThanOrEqual(r.x1);
        expect(b.z0).toBeGreaterThanOrEqual(r.z0);
        expect(b.z1).toBeLessThanOrEqual(r.z1);
        expect(r.z1 - r.z0 - (b.z1 - b.z0)).toBeGreaterThanOrEqual(0.4);
      }
    }
  });

  it("뒤 객실(선체 가운데쯤)은 더블 침대가 들어감", () => {
    const aft = hullRooms(base).filter((z) => (z.kind === "owner" || z.kind === "guest") && z.max[0] < 0);
    for (const z of aft) expect(bedFor(roomRect(z)).double).toBe(true);
  });

  it("주갑판: 실내 조타석 · 선체로 내려가는 계단 둘 · 콕핏 · 선베드", () => {
    const main = yachtPlans(base)[0];
    const t = texts(main.prims);
    expect(t).toEqual(expect.arrayContaining(["살롱", "실내 조타석", "살롱 주방", "콕핏", "앞 갑판 선베드", "텐더"]));
    expect(t.filter((x) => x === "DN")).toHaveLength(2);
    expect(texts(yachtPlans({ ...base, galley: "down" })[0].prims)).not.toContain("살롱 주방");
  });

  it("선미를 바꾸면 주갑판 평면도 바뀜(유압 승강 플랫폼 · 텐더)", () => {
    expect(texts(yachtPlans({ ...base, stern: "platform" })[0].prims)).toContain("유압 승강 플랫폼 · 텐더");
  });

  it("선체 평면: 고른 배치의 방 이름이 모두 나오고, 모든 점이 그림 범위 안", () => {
    for (const plan of yachtPlans({ ...base, cabins: "fourcrew", energy: "generator" })) {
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
    const lower = texts(yachtPlans({ ...base, cabins: "fourcrew", energy: "generator" })[1].prims);
    expect(lower).toEqual(expect.arrayContaining(["오너 객실", "게스트 객실", "욕실", "계단", "승무원실 · 해치 출입", "보조 발전기", "기관실 · 배터리", "앞 창고"]));
  });
});
