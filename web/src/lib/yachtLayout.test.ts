import { describe, expect, it } from "vitest";
import hulls from "./hulls.json";
import { halfBreadth, keelY, sAt, type HullParams } from "./hullForm";
import { cabinCount, FLOOR, innerHalfWidth, innerHalfWidthAt, layoutSpec, layoutSummary, layoutZones, ROOF, type Zone } from "./yachtLayout";

const HULL = hulls.solar_catamaran as HullParams;
const base = { cabins: "four", galley: "up", energy: "solar" } as const;
/** 선체 안 방(살롱 위 구역 제외) */
const hullRooms = (zones: Zone[]) => zones.filter((z) => z.min[1] < 0);

describe("쌍동선 실내 배치", () => {
  it("객실 수: 오너 전용 선체 3 · 객실 4 · 승무원실은 따로", () => {
    expect(cabinCount(layoutZones({ ...base, cabins: "owner3" }))).toBe(3);
    expect(cabinCount(layoutZones(base))).toBe(4);
    const crew = layoutZones({ ...base, cabins: "fourcrew" });
    expect(cabinCount(crew)).toBe(4);
    expect(crew.filter((z) => z.kind === "crew")).toHaveLength(1);
  });

  it("주방을 선체 안으로 내리면 객실이 하나 줄고, 살롱 주방 판은 없어짐", () => {
    const down = layoutZones({ ...base, galley: "down" });
    expect(cabinCount(down)).toBe(3);
    expect(down.filter((z) => z.kind === "galley").map((z) => z.label)).toEqual(["선체 주방"]);
    expect(layoutZones(base).filter((z) => z.kind === "galley").map((z) => z.label)).toEqual(["살롱 주방"]);
  });

  it("보조 발전기를 고르면 기관실에 발전기 구역이 생김", () => {
    expect(layoutZones(base).some((z) => z.kind === "generator")).toBe(false);
    expect(layoutZones({ ...base, energy: "generator" }).some((z) => z.kind === "generator")).toBe(true);
  });

  it("선체 안 방은 모두 선체 안에 들어감(폭 · 바닥 · 길이)", () => {
    const off = HULL.spacing!;
    for (const cabins of ["owner3", "four", "fourcrew"] as const) {
      for (const z of layoutZones({ ...base, cabins, galley: "down", energy: "generator" })) {
        if (z.min[1] > 0) continue; // 살롱 위 구역(살롱 · 조타석 · 살롱 주방)
        const zc = (z.min[2] + z.max[2]) / 2;
        expect(Math.abs(Math.abs(zc) - off)).toBeLessThan(1e-9); // 선체 가운데선 위
        for (const x of [z.min[0], z.max[0]]) {
          const s = sAt(HULL, x);
          expect(s).toBeGreaterThan(0);
          expect(s).toBeLessThan(1);
          expect(z.max[2] - zc).toBeLessThanOrEqual(halfBreadth(HULL, s)); // 그 자리 선체 폭 안
          expect(z.min[1]).toBeGreaterThan(keelY(HULL, s)); // 바닥이 용골보다 위
        }
      }
    }
  });

  it("같은 선체 안 방끼리 길이 방향으로 겹치지 않음", () => {
    const cases = [base, { cabins: "owner3", galley: "down", energy: "generator" }, { cabins: "fourcrew", galley: "up", energy: "generator" }] as const;
    for (const c of cases) {
      const zones = hullRooms(layoutZones(c));
      for (const side of [1, -1]) {
        const rooms = zones.filter((z) => Math.sign(z.min[2] + z.max[2]) === side).sort((a, b) => a.min[0] - b.min[0]);
        for (let i = 1; i < rooms.length; i++) expect(rooms[i].min[0]).toBeGreaterThanOrEqual(rooms[i - 1].max[0]);
      }
    }
  });

  it("현업 점검 2단계: 게스트 · 오너 객실마다 욕실, 선체마다 살롱에서 내려오는 계단", () => {
    for (const cabins of ["owner3", "four", "fourcrew"] as const) {
      for (const galley of ["up", "down"] as const) {
        const sp = layoutSpec({ cabins, galley, energy: "solar" });
        expect(sp.heads).toBe(sp.cabins); // 객실 수 = 욕실 수(전용 욕실)
        const zones = layoutZones({ cabins, galley, energy: "solar" });
        const stairs = zones.filter((z) => z.kind === "stairs");
        expect(stairs.map((z) => Math.sign(z.min[2] + z.max[2])).sort()).toEqual([-1, 1]);
      }
    }
  });

  it("오너 선체는 침실 · 서재 · 큰 욕실로 나뉨, 승무원실은 뱃머리(해치 출입)", () => {
    const owner = layoutZones({ ...base, cabins: "owner3" }).filter((z) => z.min[2] > 0 && z.min[1] < 0).map((z) => z.kind);
    expect(owner).toEqual(expect.arrayContaining(["owner", "stairs", "office", "head"]));
    const crew = layoutZones({ ...base, cabins: "fourcrew" }).find((z) => z.kind === "crew")!;
    expect(crew.min[0]).toBeGreaterThan(4); // 뱃머리 쪽
    expect(crew.label).toContain("해치");
  });

  it("살롱에 실내 조타석이 늘 있고, 주방이 위면 살롱 주방도", () => {
    const deck = (c: typeof base | { cabins: "four"; galley: "down"; energy: "solar" }) => layoutZones(c).filter((z) => z.min[1] > 0).map((z) => z.kind);
    expect(deck(base)).toEqual(["salon", "helm", "galley"]);
    expect(deck({ ...base, galley: "down" })).toEqual(["salon", "helm"]);
  });

  it("현업 점검: 선체 방은 서서 다닐 높이, 뒤 객실은 더블 침대 + 옆 통로가 들어가는 폭(가정 치수)", () => {
    expect(ROOF - FLOOR).toBeGreaterThanOrEqual(1.9); // 전에는 1.2m
    expect(FLOOR).toBeLessThan(0); // 바닥은 물 아래
    // 침대 윗면 높이(바닥 + 0.5)에서 잰 선체 안 폭: 더블 침대 1.6 + 통로 0.6
    for (const x of [-2.5, 0.5]) expect(2 * innerHalfWidthAt(x, FLOOR + 0.5)).toBeGreaterThanOrEqual(2.2);
  });

  it("전체 폭은 18m 급 파워 쌍동선 공개 치수(약 9m)와 비슷", () => {
    const outer = 2 * (HULL.spacing! + (HULL.beam / 2) * (1 + (HULL.flare ?? 0)));
    expect(outer).toBeGreaterThan(8.5);
    expect(outer).toBeLessThan(9.5);
  });

  it("뱃머리 쪽은 선체가 좁아져 방 폭도 좁아짐", () => {
    expect(innerHalfWidth(4.5, 6.1)).toBeLessThan(innerHalfWidth(-2.9, 0.9));
  });

  it("요약 한 줄: 현업 사양 표기(객실 · 욕실 · 게스트) — 모두 고른 배치에서 센 숫자", () => {
    expect(layoutSummary(base)).toBe("객실 4 · 욕실 4 · 게스트 8명 · 살롱 주방");
    expect(layoutSummary({ cabins: "fourcrew", galley: "down", energy: "generator" })).toBe("객실 3 · 욕실 3 · 게스트 6명 · 선체 주방 · 승무원실 · 보조 발전기");
  });
});
