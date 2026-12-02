import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { blueprintCameras, blueprintLayout, blueprintLines, formatMeters, frameStations } from "./blueprint";
import { VESSELS } from "./scenes";
import { buildShip, disposeShip } from "./shipModels";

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
