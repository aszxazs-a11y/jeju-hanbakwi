import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { deckAt, halfBreadth, hullGeometry, hullLines, keelY, sectionPoints, widthAtLevel, type HullParams } from "./hullForm";

const P: HullParams = { length: 12, beam: 4, freeboard: 1.1, draft: 0.6, sheer: 0.25 };

describe("선형(선체 모양) 숫자", () => {
  it("가운데가 가장 넓고, 뱃머리로 갈수록 좁아져 끝이 뾰족하다", () => {
    expect(halfBreadth(P, 0.4)).toBeCloseTo(2);
    expect(halfBreadth(P, 0.8)).toBeLessThan(2);
    expect(halfBreadth(P, 1)).toBeLessThan(0.05);
  });
  it("둥근 뱃머리(부력통)는 끝 직전까지 폭이 남는다", () => {
    expect(halfBreadth({ ...P, bow: "round" }, 0.95)).toBeGreaterThan(halfBreadth(P, 0.95));
  });
  it("용골은 가운데에서 흘수만큼 물 아래, 뱃머리에서는 올라온다", () => {
    expect(keelY(P, 0.5)).toBeCloseTo(-0.6);
    expect(keelY(P, 1)).toBeGreaterThan(-0.2);
  });
  it("갑판은 뱃머리 쪽이 더 높다(현호)", () => {
    expect(deckAt(P, 6)).toBeGreaterThan(deckAt(P, 0));
  });
  it("단면은 용골에서 갑판까지 높이가 계속 올라간다", () => {
    const sec = sectionPoints(P, 0.5);
    for (let i = 1; i < sec.length; i++) expect(sec[i][1]).toBeGreaterThanOrEqual(sec[i - 1][1]);
    expect(sec[0][0]).toBe(0);
  });
});

describe("3D 곡면", () => {
  it("크기가 길이 · 폭 · 높이와 맞다", () => {
    const { hull, deck } = hullGeometry(P);
    hull.computeBoundingBox();
    const size = hull.boundingBox!.getSize(new THREE.Vector3());
    expect(size.x).toBeCloseTo(12, 1);
    expect(size.z).toBeGreaterThan(4);
    expect(size.z).toBeLessThan(4.4);
    expect(hull.boundingBox!.min.y).toBeCloseTo(-0.6, 1);
    expect(deck.getAttribute("position").count).toBeGreaterThan(100);
  });
  it("빛 계산용 법선에 잘못된 숫자(NaN)가 없다", () => {
    const n = hullGeometry(P).hull.getAttribute("normal").array as Float32Array;
    expect(Array.from(n).some(Number.isNaN)).toBe(false);
  });
});

describe("도면용 선", () => {
  it("단면선 · 수선이 나온다", () => {
    const { sections, waterlines } = hullLines(P, 10, 4);
    expect(sections).toHaveLength(11);
    expect(waterlines.length).toBeGreaterThanOrEqual(6);
  });
  it("높이로 반폭 찾기", () => {
    const sec: [number, number][] = [
      [0, -1],
      [1, 0],
      [2, 2],
    ];
    expect(widthAtLevel(sec, -0.5)).toBeCloseTo(0.5);
    expect(widthAtLevel(sec, 1)).toBeCloseTo(1.5);
    expect(widthAtLevel(sec, 3)).toBeNull();
  });
});
