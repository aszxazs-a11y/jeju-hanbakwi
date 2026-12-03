import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { countSymbols, doorGeometry, symbolLevel, type GaSymbol } from "./gaSymbols";
import { shipSymbols } from "./shipScene";

const sym = (kind: GaSymbol["kind"], y = 1.2, extra: Partial<GaSymbol> = {}): GaSymbol => ({ kind, x: 0, y, z: 0, w: 0, l: 0, fx: 1, fz: 0, ...extra });

describe("GA 기호", () => {
  it("모형의 기호 자리(빈 점)를 읽고, 돌려 놓은 묶음 안의 문은 바깥 방향도 같이 돈다", () => {
    const ship = new THREE.Group();
    const arm = new THREE.Group();
    arm.rotation.y = Math.PI / 2; // 세로축으로 90도(웹 좌표: +x → -z)
    const door = new THREE.Object3D();
    door.position.set(3, 1, 0);
    door.userData = { sym: "door", symW: 0.9 };
    arm.add(door);
    const junk = new THREE.Object3D();
    junk.userData = { sym: "spaceship" }; // 모르는 기호는 버림
    ship.add(arm, junk);
    const list = shipSymbols(ship);
    expect(list).toHaveLength(1);
    expect(list[0].kind).toBe("door");
    expect(list[0].w).toBeCloseTo(0.9);
    expect(list[0].x).toBeCloseTo(0);
    expect(list[0].z).toBeCloseTo(-3);
    expect(list[0].fz).toBeCloseTo(-1);
  });

  it("지붕 위 기호는 지붕 평면, 갑판 · 물가 기호는 주갑판 평면", () => {
    expect(symbolLevel(sym("ladder", 4), 1.1)).toBe("roof");
    expect(symbolLevel(sym("ladder", 0.4), 1.1)).toBe("main");
    expect(symbolLevel(sym("door", 1.1), 1.1)).toBe("main");
  });

  it("문은 바깥으로 문 폭만큼 열린 문짝 + 닫히는 호", () => {
    const g = doorGeometry(sym("door", 1, { w: 1, fx: -1, fz: 0, x: -2 }));
    expect(Math.hypot(g.b.x - g.a.x, g.b.z - g.a.z)).toBeCloseTo(1); // 벽 틈 = 문 폭
    expect(g.c.x).toBeLessThan(-2); // 바깥(선미 쪽)으로 열림
    expect(Math.hypot(g.c.x - g.a.x, g.c.z - g.a.z)).toBeCloseTo(g.r);
  });

  it("종류별 개수", () => {
    const m = countSymbols([sym("bollard"), sym("bollard"), sym("hatch")]);
    expect(m.get("bollard")).toBe(2);
    expect(m.get("hatch")).toBe(1);
  });
});
