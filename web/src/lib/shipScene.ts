// 도면 시트(갑판별 평면도 · 탱크 배치도 · 안전 배치도)가 함께 쓰는 "배 한 척의 도면 재료".
// 3D 모형을 한 번만 불러와 ① 도면 선 묶음 ② 이름표 달린 부품의 상자(위치 · 크기) ③ 갑판 높이를 만들어 둡니다.
// 같은 배를 여러 시트가 동시에 그려도 모형은 한 번만 받습니다(가장 최근 배 한 척만 보관).
import * as THREE from "three";
import { blueprintLines, type BlueprintColors } from "./blueprint";
import { isSymKind, type GaSymbol } from "./gaSymbols";
import { makeShip } from "./shipLoader";
import { disposeShip } from "./shipModels";
import type { Vessel } from "./types";

export type LabeledPart = {
  name: string;
  interior: boolean; // 선체 안쪽(갑판 아래 · 객실 안) 부품
  min: [number, number, number];
  max: [number, number, number];
};

export type ShipScene = {
  lines: THREE.Group; // 도면 선(모서리 · 선도)
  box: THREE.Box3; // 배 전체를 감싼 상자
  parts: LabeledPart[];
  deckY: number; // 선체 꼭대기(갑판) 높이 — 이 아래가 '갑판 아래'
  symbols: GaSymbol[]; // GA 기호 자리(문 · 사다리 · 해치 · 계선주 · 구명환 · 구명뗏목)
};

/** 모형에 심어 둔 GA 기호 자리(userData.sym 빈 점). 묶음째 돌려 놓은 부품(원형 쉼터)도 바깥 방향이 맞게 월드 회전으로 계산 */
export function shipSymbols(ship: THREE.Object3D): GaSymbol[] {
  ship.updateMatrixWorld(true);
  const out: GaSymbol[] = [];
  const p = new THREE.Vector3();
  const q = new THREE.Quaternion();
  ship.traverse((o) => {
    const kind = o.userData.sym;
    if (!isSymKind(kind)) return;
    o.getWorldPosition(p);
    o.getWorldQuaternion(q);
    const f = new THREE.Vector3(1, 0, 0).applyQuaternion(q);
    const len = Math.hypot(f.x, f.z) || 1;
    out.push({ kind, x: p.x, y: p.y, z: p.z, w: Number(o.userData.symW) || 0, l: Number(o.userData.symL) || 0, fx: f.x / len, fz: f.z / len });
  });
  return out;
}

/** 모형에서 이름표 달린 부품의 상자 목록 */
export function labeledParts(ship: THREE.Object3D): LabeledPart[] {
  ship.updateMatrixWorld(true);
  const out: LabeledPart[] = [];
  ship.traverse((o) => {
    if (!o.userData.label || o.userData.noDrawing) return; // 유도 펜스처럼 도면에서 빼는 부품은 제외
    const b = new THREE.Box3().setFromObject(o);
    if (b.isEmpty()) return;
    out.push({ name: o.userData.label as string, interior: Boolean(o.userData.interior), min: b.min.toArray(), max: b.max.toArray() });
  });
  return out;
}

/** 선체(hull 표시가 붙은 물체) 꼭대기 높이. 쌍동선 · 수중익선처럼 선체가 들려 있어도 맞게 */
export function hullTop(ship: THREE.Object3D, fallback: number) {
  let top = -Infinity;
  ship.traverse((o) => {
    if (o.userData.hull) top = Math.max(top, new THREE.Box3().setFromObject(o).max.y);
  });
  return Number.isFinite(top) ? top : fallback;
}

let cached: { key: string; scene: Promise<ShipScene> } | null = null;

export function loadShipScene(vessel: Vessel, colors: BlueprintColors): Promise<ShipScene> {
  const key = `${vessel.slug}:${vessel.assumed_length_m ?? ""}`;
  if (cached?.key === key) return cached.scene;
  const old = cached;
  const scene = makeShip(vessel).then((ship) => {
    const { group, box } = blueprintLines(ship, colors);
    const result = { lines: group, box, parts: labeledParts(ship), symbols: shipSymbols(ship), deckY: hullTop(ship, box.min.y + (box.max.y - box.min.y) * 0.3) };
    disposeShip(ship);
    return result;
  });
  cached = { key, scene };
  // 다른 배로 바뀌면 이전 배의 도면 선은 치웁니다
  old?.scene.then((s) => disposeShip(s.lines)).catch(() => {});
  return scene;
}
