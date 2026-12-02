import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { blueprintCameras, blueprintLayout, blueprintLines, compartments, formatMeters, formatMm, frameStations, sheetInfo } from "./blueprint";
import { VESSELS } from "./scenes";
import { buildShip, disposeShip } from "./shipModels";

describe("수밀격벽 · 구획(개념)", () => {
  it("선미 · 선수 공간이 양 끝에 있고, 구획이 빈틈없이 이어진다", () => {
    const { rooms, bulkheads } = compartments(
      [
        { name: "배터리 팩", x0: -0.6, x1: 2.1 },
        { name: "전기 추진 모터", x0: -4.1, x1: -3.1 },
        { name: "어획물 수조", x0: -3.7, x1: -2.3 },
      ],
      12,
    );
    expect(rooms[0].name).toContain("A.P.");
    expect(rooms[rooms.length - 1].name).toContain("F.P.");
    for (let i = 1; i < rooms.length; i++) expect(rooms[i].x0).toBeCloseTo(rooms[i - 1].x1);
    expect(rooms[0].x0).toBeCloseTo(-6);
    expect(rooms[rooms.length - 1].x1).toBeCloseTo(6);
    // 겹치는 모터 · 수조는 한 구획, 배터리는 따로 → 격벽 3개(선미 · 사이 · 선수)
    expect(bulkheads).toHaveLength(3);
    expect(rooms.find((r) => r.name.includes("배터리"))?.kind).toBe("tank");
  });
  it("안쪽 부품이 없으면 가운데는 빈 공간", () => {
    const { rooms } = compartments([], 10);
    expect(rooms.map((r) => r.kind)).toEqual(["peak", "void", "peak"]);
  });
  it("원형 부유체는 선수 · 선미 공간 없이 안쪽 구획만", () => {
    const { rooms, bulkheads } = compartments(
      [
        { name: "태양광 배터리", x0: -1.6, x1: 0.4 },
        { name: "식수 탱크", x0: 1.0, x1: 2.0 },
      ],
      6,
      true,
    );
    expect(rooms.some((r) => r.kind === "peak")).toBe(false);
    expect(rooms[0].x0).toBeCloseTo(-3);
    expect(rooms[rooms.length - 1].x1).toBeCloseTo(3);
    expect(bulkheads).toHaveLength(1);
  });
  it("치수는 mm, 천 단위 쉼표", () => {
    expect(formatMm(12)).toBe("12,000");
    expect(formatMm(4.5)).toBe("4,500");
  });
});

describe("도면 배치", () => {
  const size = { L: 12, H: 4, B: 4 };
  it("세 그림이 화면 안에 들어가고 서로 겹치지 않는다", () => {
    const { profile, plan, front } = blueprintLayout(600, 400, size);
    for (const r of [profile, plan, front]) {
      expect(r.x).toBeGreaterThanOrEqual(0);
      expect(r.y).toBeGreaterThanOrEqual(0);
      expect(r.x + r.w).toBeLessThanOrEqual(600);
      expect(r.y + r.h).toBeLessThanOrEqual(400);
    }
    expect(plan.y).toBeGreaterThan(profile.y + profile.h);
    expect(front.x).toBeGreaterThan(profile.x + profile.w);
  });
  it("세 그림이 같은 축척이다", () => {
    const { scale, profile, plan, front } = blueprintLayout(900, 500, size);
    expect(profile.w / size.L).toBeCloseTo(scale);
    expect(plan.h / size.B).toBeCloseTo(scale);
    expect(front.h / size.H).toBeCloseTo(scale);
  });
  it("늑골 번호: 큰 배 1m, 작은 배 0.5m 간격, 선미가 0번", () => {
    const big = frameStations(-10, 10);
    expect(big.spacing).toBe(1);
    expect(big.frames[0]).toEqual({ n: 0, x: -10 });
    expect(big.frames.at(-1)?.n).toBe(20);
    expect(frameStations(-4, 4).spacing).toBe(0.5);
  });
  it("치수 글자", () => {
    expect(formatMeters(12)).toBe("12m");
    expect(formatMeters(4.46)).toBe("4.5m");
    expect(formatMeters(1.7)).toBe("1.7m");
  });
});

describe("도면 선", () => {
  it("배마다 선이 나오고, 카메라 크기가 배 크기와 같다", () => {
    for (const v of VESSELS) {
      const ship = buildShip(v.slug, v.assumed_length_m, v.assumed_beam_m);
      const { group, box } = blueprintLines(ship, { line: 0xffffff, inner: 0x88ccff, accent: 0xff9900 });
      expect(group.children.length).toBeGreaterThan(20);
      const cams = blueprintCameras(box);
      expect(cams.size.L).toBeGreaterThan((v.assumed_length_m ?? 0) * 0.9);
      expect(cams.profile.right - cams.profile.left).toBeCloseTo(cams.size.L);
      disposeShip(ship);
      disposeShip(group);
    }
  });
  it("안쪽 부품은 점선으로 그린다", () => {
    const ship = buildShip("haenyeo_support", 12, 4);
    const { group } = blueprintLines(ship, { line: 1, inner: 2, accent: 3 });
    const dashed = group.children.filter((c) => c instanceof THREE.LineSegments && c.material instanceof THREE.LineDashedMaterial);
    expect(dashed.length).toBeGreaterThan(1);
  });
});

describe("도면 세트(시트)", () => {
  it("시트마다 종류 기호와 번호가 붙은 도면번호 · 시트 번호를 만든다", () => {
    expect(sheetInfo("JJ-01-GA-001", "ga")).toMatchObject({ no: "JJ-01-GA-001", of: "SHEET 1 OF 2" });
    expect(sheetInfo("JJ-03-GA-001", "lines")).toMatchObject({ no: "JJ-03-LP-002", of: "SHEET 2 OF 2", code: "LP" });
  });
});
