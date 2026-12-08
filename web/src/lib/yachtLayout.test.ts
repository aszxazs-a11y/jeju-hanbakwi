import { describe, expect, it } from "vitest";
import hulls from "./hulls.json";
import { halfBreadth, keelY, sAt, type HullParams } from "./hullForm";
import { FLOOR, innerHalfWidth, layoutSummary, layoutZones, ROOF, SALON_HALF, SALON_Y, UPPER_Y, type Zone } from "./yachtLayout";

const HULL = hulls.tour_catamaran as HullParams;
const theater = { seating: "theater" } as const;
const table = { seating: "table" } as const;
/** 선체 안 칸(갑판 위 구역 제외) */
const hullRooms = (zones: Zone[]) => zones.filter((z) => z.min[1] < 0);
const labels = (zones: Zone[]) => zones.map((z) => z.label);

describe("전기 레저관광선 배치", () => {
  it("관광선 칸: 객실 · 화장실 · 구명조끼 보관 · 승하선 갑판 · 위층 조타실", () => {
    expect(labels(layoutZones(theater))).toEqual(expect.arrayContaining(["객실 · 극장식 좌석", "화장실", "구명조끼 보관", "승하선 · 대기 갑판", "조타실 (위층)"]));
  });

  it("개인 요트 칸(침실 · 욕실 · 주방 · 승무원 휴게실 · 계단)은 없음", () => {
    for (const c of [theater, table]) expect(labels(layoutZones(c)).join(" ")).not.toMatch(/객실 \d|침실|휴식 객실|욕실|주방|승무원|계단|살롱/);
  });

  it("손님은 주갑판에만: 선체 안은 기계 공간(전동기 · 배터리 · 창고 · 탱크 · 수밀 구획)", () => {
    for (const c of [theater, table]) {
      expect(new Set(hullRooms(layoutZones(c)).map((z) => z.kind))).toEqual(new Set(["tech", "store", "tank", "void"]));
    }
  });

  it("선체마다 전동기실 · 배터리실", () => {
    const z = layoutZones(theater);
    for (const name of ["전동기실", "배터리실"]) expect(z.filter((x) => x.label === name).map((x) => Math.sign(x.min[2] + x.max[2])).sort()).toEqual([-1, 1]);
  });

  it("조타실은 위층(객실 지붕 위), 좌석은 주갑판 객실 안", () => {
    const z = layoutZones(table);
    expect(z.find((x) => x.kind === "helm")!.min[1]).toBeGreaterThan(UPPER_Y - 0.01);
    for (const s of z.filter((x) => x.kind === "seat")) {
      expect(s.min[1]).toBeGreaterThan(SALON_Y);
      expect(Math.abs(s.min[2])).toBeLessThanOrEqual(SALON_HALF);
      expect(Math.abs(s.max[2])).toBeLessThanOrEqual(SALON_HALF);
    }
  });

  it("좌석 배치를 바꾸면 좌석 모양이 바뀜(극장식은 가운데 통로, 테이블은 창가 탁자)", () => {
    const seats = (c: typeof theater | typeof table) => layoutZones(c).filter((x) => x.kind === "seat");
    expect(seats(theater).every((s) => Math.min(Math.abs(s.min[2]), Math.abs(s.max[2])) >= 0.6)).toBe(true);
    expect(layoutZones(table).some((x) => x.kind === "store" && x.label === "")).toBe(true); // 탁자
    expect(seats(theater).length).not.toBe(seats(table).length);
  });

  it("선체 안 칸은 모두 선체 안에 들어감(폭 · 바닥 · 길이)", () => {
    const off = HULL.spacing!;
    for (const z of hullRooms(layoutZones(theater))) {
      const zc = (z.min[2] + z.max[2]) / 2;
      expect(Math.abs(Math.abs(zc) - off)).toBeLessThan(1e-9);
      for (const x of [z.min[0], z.max[0]]) {
        const s = sAt(HULL, x);
        expect(s).toBeGreaterThan(0);
        expect(s).toBeLessThan(1);
        expect(z.max[2] - zc).toBeLessThanOrEqual(halfBreadth(HULL, s));
        expect(z.min[1]).toBeGreaterThan(keelY(HULL, s));
      }
    }
  });

  it("같은 선체 안 칸끼리 길이 방향으로 겹치지 않음", () => {
    const zones = hullRooms(layoutZones(theater));
    for (const side of [1, -1]) {
      const rooms = zones.filter((z) => Math.sign(z.min[2] + z.max[2]) === side).sort((a, b) => a.min[0] - b.min[0]);
      for (let i = 1; i < rooms.length; i++) expect(rooms[i].min[0]).toBeGreaterThanOrEqual(rooms[i - 1].max[0]);
    }
  });

  it("선체 안은 정비하러 들어갈 높이(가정 치수), 뱃머리 쪽은 좁아짐", () => {
    expect(ROOF - FLOOR).toBeGreaterThanOrEqual(1.9);
    expect(innerHalfWidth(2.4, 6.0)).toBeLessThan(innerHalfWidth(-4.8, -0.8));
  });

  it("요약 한 줄: 고른 배치에서 센 칸 수만, 정원(사람 수)은 쓰지 않음", () => {
    expect(layoutSummary(theater)).toBe("객실 · 극장식 좌석 · 화장실 2 · 위층 조타실 · 전망 갑판 · 선체 배터리실 2");
    expect(layoutSummary(table)).toContain("객실 · 테이블 좌석");
    for (const c of [theater, table]) expect(layoutSummary(c)).not.toMatch(/명|정원/);
  });
});
