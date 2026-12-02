// 배 5종의 "개념 설계 모형". 선체는 선체 곡면 생성기(hullForm)로, 위 구조와 부품은 shipParts 로 조립합니다.
// 안쪽 부품(배터리 · 모터 · 연료전지 · 좌석 …)은 역할 설명에 나온 것만 개념적으로 배치했어요. (학습용 · 트윈쉽스의 실제 설계 아님)
// 좌표: x = 길이(+x 뱃머리), y = 위(물 높이 0), z = 폭(+z 우현). 단위 미터.
import * as THREE from "three";
import { deckAt, sectionPoints, sAt, type HullParams } from "./hullForm";
import hullsJson from "./hulls.json";

/** 배 5종 선형 숫자(블렌더 스크립트와 같은 파일) */
export const HULLS = hullsJson as unknown as Record<"haenyeo_support" | "floating_shelter" | "debris_drone" | "wind_ctv" | "electric_yacht", HullParams>;
import {
  deckMaterial,
  hullMesh,
  hullPaint,
  inner,
  lifeRing,
  mat,
  mullions,
  named,
  navLight,
  PAINT,
  profileSolid,
  propeller,
  railing,
  rbox,
  rod,
  shell,
  tank,
  v,
} from "./shipParts";

/** x 위치의 갑판 가장자리 반폭(난간 · 범퍼 자리) */
function gunwale(p: HullParams, x: number) {
  const sec = sectionPoints(p, sAt(p, x));
  return sec[sec.length - 1][0];
}

/** 뱃머리 난간 경로: from(x) 부터 뱃머리 끝까지 우현 → 끝 → 좌현 */
function bowRailPath(p: HullParams, from: number, inset = 0.12): [number, number][] {
  const tip = p.length / 2 - 0.35;
  const xs = Array.from({ length: 6 }, (_, i) => from + ((tip - 0.4 - from) * i) / 5);
  const star = xs.map((x) => [x, Math.max(0.05, gunwale(p, x) - inset)] as [number, number]);
  return [...star, [tip, 0], ...star.map(([x, z]) => [x, -z] as [number, number]).reverse()];
}

// ── 1. 해녀작업지원선 ────────────────────────────────────
function haenyeoSupport() {
  const g = new THREE.Group();
  const p = HULLS.haenyeo_support;
  const deck = (x: number) => deckAt(p, x);
  g.add(hullMesh(p, hullPaint(PAINT.white, PAINT.teal, PAINT.orange, 0.06, 0.2)));

  // 조타실(앞쪽이 비스듬한 선실) + 둘러싼 창
  const yb = deck(0.4);
  const house = new THREE.Group();
  house.add(profileSolid([[-1.2, 0], [2.0, 0], [2.0, 0.95], [1.45, 2.0], [-1.2, 2.0]], 2.9, mat.paint(PAINT.white)));
  house.add(profileSolid([[-1.26, 1.05], [1.98, 1.05], [1.54, 1.86], [-1.26, 1.86]], 2.96, mat.glass(), 0.02));
  house.add(rbox(3.7, 0.1, 3.2, mat.paint(PAINT.white), 0.35, 2.05, 0));
  house.position.y = yb;
  g.add(shell(house));
  g.add(mullions([-0.4, 0.4, 1.2], yb + 1.05, yb + 1.86, 1.49));
  g.add(rbox(2.6, 0.05, 2.4, mat.solar(), 0.2, yb + 2.13, 0));
  g.add(rod(v(-0.2, yb + 2.1, 0), v(-0.2, yb + 3.3, 0), 0.04, mat.metal()));
  const radar = new THREE.Mesh(new THREE.SphereGeometry(0.25, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat.paint(PAINT.white));
  radar.position.set(0.7, yb + 2.17, 0);
  g.add(radar, navLight(-0.2, yb + 3.36, 0, 0xffffff), navLight(1.75, yb + 1.0, 1.48, 0x22c55e), navLight(1.75, yb + 1.0, -1.48, 0xef4444));
  g.add(lifeRing(-1.27, yb + 1.25, 0, "x"));

  // 뒤 갑판: 그늘막 + 의자(물질 뒤 쉬는 자리)
  const pole = mat.metal();
  for (const x of [-1.6, -4.8]) for (const z of [-1.55, 1.55]) g.add(rod(v(x, deck(x), z), v(x, yb + 2.0, z), 0.04, pole));
  g.add(rbox(3.8, 0.08, 3.5, mat.matte(PAINT.orange), -3.2, yb + 2.02, 0));
  for (const z of [-1.35, 1.35]) g.add(rbox(2.6, 0.42, 0.5, mat.matte(PAINT.teak), -3.2, deck(-3.2) + 0.21, z));

  // 승하선 발판 + 사다리 + 손잡이: 물에서 배로 쉽게 올라오도록
  g.add(named(rbox(1.0, 0.12, 3.3, mat.matte(PAINT.grey), -6.45, 0.32, 0), "승하선 발판"));
  const yellow = mat.paint(PAINT.yellow);
  for (const z of [-0.38, 0.38]) g.add(rod(v(-6.85, 0.4, z), v(-7.15, -1.1, z), 0.03, yellow));
  for (let i = 1; i <= 4; i++) {
    const t = i / 5;
    g.add(rod(v(-6.85 - 0.3 * t, 0.4 - 1.5 * t, -0.38), v(-6.85 - 0.3 * t, 0.4 - 1.5 * t, 0.38), 0.025, yellow));
  }
  for (const z of [-1.45, 1.45]) {
    g.add(rod(v(-6.9, 0.38, z), v(-6.9, 1.35, z), 0.03, mat.metal()));
    g.add(rod(v(-6.9, 1.35, z), v(-6.05, deck(-6) + 0.75, z), 0.03, mat.metal()));
  }

  g.add(railing(bowRailPath(p, 2.2), deck));
  for (const x of [-2, 0.5, 3]) for (const s of [-1, 1]) {
    const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.4, 6, 12), mat.matte(PAINT.navy));
    f.position.set(x, deck(x) - 0.4, s * (gunwale(p, x) + 0.12));
    g.add(f);
  }

  // 안쪽
  g.add(inner(rbox(2.4, 0.42, 1.5, mat.inner(PAINT.battery), 0.6, -0.08, 0), "배터리 팩"));
  const motor = new THREE.Group();
  motor.add(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.9, 20).rotateZ(Math.PI / 2), mat.inner(PAINT.motor)));
  motor.position.set(-3.6, -0.1, 0);
  g.add(inner(motor, "전기 추진 모터"));
  g.add(rod(v(-4.05, -0.18, 0), v(-5.55, -0.78, 0), 0.04, mat.metal()));
  g.add(propeller(-5.62, -0.8, 0, 0.32), rbox(0.5, 0.6, 0.05, mat.metal(PAINT.grey), -5.95, -0.55, 0));
  const rest = new THREE.Group();
  rest.add(rbox(2.0, 0.45, 0.55, mat.inner(PAINT.seat), -0.1, yb + 0.23, -1.05));
  rest.add(rbox(0.5, 0.6, 0.25, mat.inner(PAINT.orange), -0.9, yb + 0.3, 1.15));
  g.add(inner(rest, "온열 쉼터"));
  g.add(inner(rbox(0.6, 1.0, 1.1, mat.inner(PAINT.seat), 1.5, yb + 0.5, 0.6), "조타석"));
  const tankMat = mat.inner(PAINT.water);
  tankMat.transparent = true;
  tankMat.opacity = 0.75;
  g.add(inner(rbox(1.4, 0.6, 1.3, tankMat, -3.0, deck(-3) - 0.4, 0), "어획물 수조"));
  return g;
}

// ── 2. 해상 부유 쉼터 ────────────────────────────────────
function floatingShelter() {
  const g = new THREE.Group();
  const p = HULLS.floating_shelter;
  for (const z of [-2.3, 2.3]) {
    const pontoon = hullMesh(p, hullPaint(PAINT.white, PAINT.antifoul, PAINT.orange, 0.06, 0.2), "nonskid");
    pontoon.position.z = z;
    if (z < 0) named(pontoon, "부력통");
    g.add(pontoon);
  }
  for (const x of [-3, 0, 3]) g.add(shell(rbox(0.25, 0.22, 5.4, mat.metal(PAINT.grey), x, 0.66, 0)));
  const top = 0.96;
  const planks = deckMaterial("teak");
  planks.map?.repeat.set(1, 6);
  g.add(shell(rbox(8.3, 0.2, 6.0, planks, 0, top - 0.1, 0)));

  // 쉼터 집: 벽 · 큰 창 · 문 · 박공지붕(태양광)
  const house = new THREE.Group();
  house.add(rbox(4.6, 2.3, 3.8, mat.paint(PAINT.white), -0.5, top + 1.15, 0, 0.08));
  house.add(rbox(4.64, 0.8, 3.84, mat.glass(), -0.5, top + 1.45, 0, 0.02));
  house.add(rbox(0.06, 1.8, 0.9, mat.paint(PAINT.teal), 1.83, top + 0.9, 0, 0.02));
  g.add(mullions([-2.0, -1.0, 0, 1.0], top + 1.05, top + 1.85, 1.93));
  const tri = new THREE.Shape([new THREE.Vector2(-2.15, 0), new THREE.Vector2(2.15, 0), new THREE.Vector2(0, 1.0)]);
  const roofGeo = new THREE.ExtrudeGeometry(tri, { depth: 5.0, bevelEnabled: false });
  roofGeo.translate(0, 0, -2.5);
  roofGeo.rotateY(Math.PI / 2);
  const roof = new THREE.Mesh(roofGeo, mat.solar());
  roof.position.set(-0.5, top + 2.3, 0);
  house.add(roof);
  g.add(shell(house));

  const rect: [number, number][] = [];
  for (const x of [-4, -2.7, -1.3, 0, 1.3, 2.7, 4]) rect.push([x, 2.9]);
  for (const z of [1.45, 0, -1.45]) rect.push([4, z]);
  for (const x of [4, 2.7, 1.3, 0, -1.3, -2.7, -4]) rect.push([x, -2.9]);
  for (const z of [-1.45, 0, 1.45, 2.9]) rect.push([-4, z]);
  g.add(railing(rect, () => top));

  // 조업 알림등 · 깃발: 주변 배에 "해녀 조업 중"을 알림
  const mast = new THREE.Group();
  mast.add(rod(v(3.6, top, 2.5), v(3.6, top + 3.2, 2.5), 0.05, mat.metal()));
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 12), mat.glow(PAINT.orange));
  lamp.position.set(3.6, top + 3.32, 2.5);
  mast.add(lamp, rbox(0.7, 0.45, 0.02, mat.matte(PAINT.orange), 3.97, top + 2.85, 2.5, 0.005));
  g.add(named(mast, "조업 알림등"));
  for (const x of [2.6, 3.0]) g.add(rod(v(x, top, 3.0), v(x, -0.9, 3.25), 0.03, mat.paint(PAINT.yellow)));
  for (let i = 1; i <= 4; i++) {
    const y = top - ((top + 0.9) * i) / 5;
    const z = 3.0 + (0.25 * i) / 5;
    g.add(rod(v(2.6, y, z), v(3.0, y, z), 0.025, mat.paint(PAINT.yellow)));
  }
  g.add(lifeRing(-3.0, top + 0.55, 2.95));

  // 안쪽
  const benches = new THREE.Group();
  for (const z of [-1.45, 1.45]) benches.add(rbox(3.2, 0.45, 0.55, mat.inner(PAINT.seat), -0.7, top + 0.23, z));
  benches.add(rbox(1.2, 0.7, 0.8, mat.inner(PAINT.teak), -0.7, top + 0.35, 0));
  g.add(inner(benches, "휴게실"));
  g.add(inner(rbox(0.5, 0.4, 0.18, mat.inner(0xef4444), -2.6, top + 1.5, -1.8), "구급함"));
  g.add(inner(rbox(2.4, 0.35, 0.7, mat.inner(PAINT.battery), 0, 0.12, 2.3), "태양광 배터리"));
  return g;
}

// ── 3. 부유물 수거 무인선 (쌍동선) ───────────────────────
function debrisDrone() {
  const g = new THREE.Group();
  const p = HULLS.debris_drone;
  for (const z of [-1.85, 1.85]) {
    const h = hullMesh(p, hullPaint(PAINT.white, PAINT.teal, PAINT.yellow, 0.06, 0.22), "nonskid");
    h.position.z = z;
    g.add(h);
    // 뒤쪽 추진기(포드)
    g.add(tank(1.2, 0.18, mat.metal(PAINT.grey), -4.2, -0.55, z), propeller(-4.9, -0.55, z, 0.25));
  }
  const dy = 1.26;
  g.add(shell(rbox(6.4, 0.32, 5.0, mat.matte(PAINT.grey), -1.4, dy - 0.16, 0)));

  // 컨베이어: 선체 사이 물에서 갑판으로 비스듬히 올라가며 쓰레기를 걷어 올림
  const belt = new THREE.Group();
  for (const z of [-1.0, 1.0]) belt.add(rbox(4.4, 0.35, 0.08, mat.paint(PAINT.yellow), 0, 0.12, z));
  belt.add(rbox(4.4, 0.06, 1.9, mat.matte(PAINT.dark)));
  for (let i = 0; i < 11; i++) belt.add(rbox(0.06, 0.1, 1.9, mat.metal(), -2.1 + i * 0.42, 0.07, 0, 0.01));
  belt.position.set(3.0, 0.5, 0);
  belt.rotation.z = -0.36;
  g.add(named(belt, "수거 컨베이어"));

  const bin = new THREE.Group();
  bin.add(rbox(2.6, 1.1, 3.0, mat.paint(PAINT.orange), -0.9, dy + 0.55, 0));
  bin.add(rbox(2.3, 0.02, 2.7, mat.matte(PAINT.dark), -0.9, dy + 1.11, 0, 0.005));
  g.add(named(bin, "수거함"));

  // 태양광 지붕 + 수소 탱크
  for (const x of [-2.8, -4.4]) for (const z of [-1.9, 1.9]) g.add(rod(v(x, dy, z), v(x, dy + 1.65, z), 0.04, mat.metal()));
  g.add(rbox(2.2, 0.06, 4.2, mat.solar(), -3.6, dy + 1.68, 0));
  const tanks = new THREE.Group();
  for (const x of [-3.2, -4.0]) tanks.add(tank(3.2, 0.3, mat.paint(0xe8eef2), x, dy + 0.35, 0, "z"));
  g.add(named(tanks, "수소 탱크"));

  // 자율운항 센서: 사람이 타지 않으니 선실 대신 센서 기둥
  const sensor = new THREE.Group();
  sensor.add(rod(v(0.9, dy, 0), v(0.9, dy + 2.2, 0), 0.05, mat.metal()));
  const lidar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.22, 24), mat.matte(PAINT.dark));
  lidar.position.set(0.9, dy + 2.32, 0);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.22, 20, 14), mat.paint(PAINT.white));
  dome.position.set(0.9, dy + 1.7, 0);
  sensor.add(lidar, dome, rbox(0.25, 0.18, 0.3, mat.matte(PAINT.dark), 1.12, dy + 1.4, 0));
  sensor.add(rod(v(0.75, dy + 2.0, 0.2), v(0.75, dy + 3.0, 0.2), 0.012, mat.matte(PAINT.dark)));
  g.add(named(sensor, "자율운항 센서"));
  g.add(navLight(0.9, dy + 2.5, 0, 0xffffff));

  // 안쪽
  g.add(inner(rbox(1.6, 0.42, 0.7, mat.inner(PAINT.hydrogen), -2.0, 0.25, 1.85), "수소 연료전지"));
  g.add(inner(rbox(1.6, 0.4, 0.7, mat.inner(PAINT.battery), -2.0, 0.25, -1.85), "배터리"));
  return g;
}

// ── 4. 해상풍력 인력이송선 (수중익 쌍동선) ────────────────
function windCtv() {
  const g = new THREE.Group();
  const p = HULLS.wind_ctv;
  const lift = 0.9; // 수중익이 선체를 물 위로 들어 올린 높이
  for (const z of [-2.35, 2.35]) {
    const h = hullMesh(p, hullPaint(PAINT.white, PAINT.navy, PAINT.yellow, 0.06, 0.3), "nonskid");
    h.position.set(0, lift, z);
    g.add(h);
  }
  const Y = lift + 1.7; // 가로 갑판 윗면
  g.add(shell(rbox(16.5, 0.5, 7.2, mat.paint(PAINT.white), -1.2, Y - 0.25, 0)));
  g.add(shell(rbox(1.6, 0.3, 4.6, mat.matte(PAINT.grey), 7.8, Y - 0.15, 0)));

  // 객실 + 위층 조타실
  const cabin = new THREE.Group();
  cabin.add(profileSolid([[-3.5, 0], [5.5, 0], [5.5, 0.9], [4.2, 2.5], [-3.5, 2.5]], 6.6, mat.paint(PAINT.white)));
  cabin.add(profileSolid([[-3.62, 1.05], [5.41, 1.05], [4.51, 2.15], [-3.62, 2.15]], 6.66, mat.glass(), 0.02));
  cabin.add(profileSolid([[0.2, 2.5], [3.6, 2.5], [3.6, 3.0], [3.0, 4.1], [0.2, 4.1]], 3.8, mat.paint(PAINT.white)));
  cabin.add(profileSolid([[0.1, 3.15], [3.55, 3.15], [3.14, 3.9], [0.1, 3.9]], 3.86, mat.glass(), 0.02));
  cabin.add(rbox(3.8, 0.08, 4.2, mat.paint(PAINT.yellow), 1.8, 4.14, 0));
  cabin.position.y = Y;
  g.add(shell(cabin));
  g.add(mullions([-2.4, -1.2, 0, 1.2, 2.4, 3.6], Y + 1.05, Y + 2.15, 3.34), mullions([1.2, 2.2], Y + 3.15, Y + 3.9, 1.94));
  g.add(rod(v(1.0, Y + 4.18, 0), v(1.0, Y + 5.6, 0), 0.05, mat.metal()));
  g.add(rbox(1.6, 0.08, 0.15, mat.matte(PAINT.dark), 1.0, Y + 5.0, 0), navLight(1.0, Y + 5.66, 0, 0xffffff));
  g.add(navLight(5.3, Y + 1.0, 3.32, 0x22c55e), navLight(5.3, Y + 1.0, -3.32, 0xef4444));

  // 뱃머리 접안 범퍼: 풍력 발전기 기둥에 배를 밀착해 사람이 건너감
  g.add(named(rbox(1.1, 1.8, 5.4, mat.matte(PAINT.dark), 8.6, Y - 0.2, 0, 0.25), "접안 범퍼"));
  g.add(railing([[-3.6, 3.5], [-5.5, 3.5], [-7.5, 3.5], [-9.4, 3.5], [-9.4, 1.2], [-9.4, -1.2], [-9.4, -3.5], [-7.5, -3.5], [-5.5, -3.5], [-3.6, -3.5]], () => Y));
  const tanks = new THREE.Group();
  for (const x of [-5.6, -6.5, -7.4]) tanks.add(tank(2.8, 0.32, mat.paint(0xe8eef2), x, Y + 0.4, 0, "z"));
  tanks.add(rbox(2.8, 0.1, 3.0, mat.metal(PAINT.grey), -6.5, Y + 0.05, 0));
  g.add(named(tanks, "수소 탱크"));

  // 수중익(물속 날개) + 받침 + 추진기
  const foils = new THREE.Group();
  const dark = mat.metal(0x2a3340);
  for (const x of [6.0, -6.5]) {
    foils.add(rbox(1.1, 0.1, 7.6, dark, x, -0.75, 0, 0.04));
    for (const z of [-2.35, 2.35]) foils.add(rbox(0.4, 0.85, 0.12, dark, x, -0.33, z, 0.03));
  }
  g.add(named(foils, "수중익"));
  for (const z of [-2.35, 2.35]) g.add(tank(1.4, 0.2, mat.metal(PAINT.grey), -6.9, -0.75, z), propeller(-7.75, -0.75, z, 0.35));

  // 안쪽
  const seats = new THREE.Group();
  for (const x of [-2.6, -1.5, -0.4]) for (const z of [-2.2, -1.5, 1.5, 2.2]) seats.add(rbox(0.55, 0.9, 0.55, mat.inner(PAINT.seat), x, Y + 0.45, z));
  g.add(inner(seats, "승객석"));
  const helm = new THREE.Group();
  helm.add(rbox(0.8, 0.9, 2.6, mat.inner(PAINT.seat), 3.0, Y + 2.95, 0));
  for (const z of [-0.6, 0.6]) helm.add(rbox(0.55, 0.9, 0.55, mat.inner(PAINT.motor), 1.9, Y + 2.95, z));
  g.add(inner(helm, "조타실"));
  g.add(inner(rbox(3.0, 0.6, 0.9, mat.inner(PAINT.hydrogen), -4.0, lift + 0.35, 2.35), "수소 연료전지"));
  g.add(inner(rbox(3.0, 0.55, 0.9, mat.inner(PAINT.battery), 1.0, lift + 0.3, 2.35), "배터리"));
  return g;
}

// ── 5. 전기추진 레저선 ───────────────────────────────────
function electricYacht() {
  const g = new THREE.Group();
  const p = HULLS.electric_yacht;
  const deck = (x: number) => deckAt(p, x);
  g.add(hullMesh(p, hullPaint(PAINT.white, PAINT.dark, PAINT.navy, 0.04, 0.55), "teak"));

  // 낮고 날렵한 선실 + 크게 두른 검은 유리 + 하드톱(태양광)
  const yb = deck(-3.5);
  const cabin = new THREE.Group();
  cabin.add(profileSolid([[-3.5, 0], [3.6, 0], [2.2, 0.85], [0.6, 1.2], [-3.2, 1.2], [-3.5, 1.0]], 3.5, mat.paint(PAINT.white), 0.08));
  cabin.add(profileSolid([[-3.0, 0.35], [3.05, 0.35], [2.18, 0.87], [0.62, 1.15], [-3.0, 1.15]], 3.58, mat.glass(), 0.02));
  cabin.add(rbox(4.2, 0.1, 3.4, mat.paint(PAINT.white), -3.9, 1.27, 0));
  cabin.position.y = yb;
  g.add(shell(cabin));
  g.add(mullions([-1.8, -0.4, 1.0], yb + 0.36, yb + 1.12, 1.8));
  g.add(rbox(3.6, 0.04, 3.0, mat.solar(), -3.9, yb + 1.34, 0));
  for (const z of [-1.5, 1.5]) g.add(rod(v(-5.8, deck(-5.8), z), v(-5.8, yb + 1.22, z), 0.04, mat.metal()));

  // 뒤 칸(콕핏) 의자 · 탁자, 수영 발판, 앞 선베드, 뱃머리 난간
  const cream = mat.matte(0xefe7da);
  g.add(rbox(0.6, 0.45, 3.0, cream, -6.3, deck(-6.3) + 0.22, 0));
  for (const z of [-1.4, 1.4]) g.add(rbox(1.6, 0.45, 0.55, cream, -5.4, deck(-5.4) + 0.22, z));
  g.add(rbox(0.9, 0.05, 0.7, mat.matte(PAINT.teak), -5.2, deck(-5.2) + 0.7, 0));
  g.add(rbox(1.1, 0.1, 4.0, mat.matte(PAINT.teak), -7.5, 0.35, 0));
  g.add(rbox(2.2, 0.22, 1.9, cream, 4.3, deck(4.3) + 0.12, 0));
  g.add(railing(bowRailPath(p, 2.6), deck, 0.7));
  g.add(navLight(-3.9, yb + 1.45, 0, 0xffffff), navLight(3.0, deck(3) + 0.1, 1.6, 0x22c55e), navLight(3.0, deck(3) + 0.1, -1.6, 0xef4444));

  // 안쪽
  const saloon = new THREE.Group();
  saloon.add(rbox(2.4, 0.45, 0.6, mat.inner(PAINT.seat), -0.9, yb + 0.23, -1.2));
  saloon.add(rbox(1.0, 0.6, 0.6, mat.inner(PAINT.teak), -0.9, yb + 0.3, -0.4));
  g.add(inner(saloon, "객실"));
  g.add(inner(rbox(0.7, 0.9, 1.0, mat.inner(PAINT.motor), 2.0, yb + 0.45, 1.0), "조타석"));
  g.add(inner(rbox(2.2, 0.35, 1.8, mat.inner(0xe2e8f0), 4.0, 0.6, 0), "선수 침실"));
  g.add(inner(rbox(3.0, 0.42, 1.6, mat.inner(PAINT.battery), -1.0, -0.05, 0), "배터리 팩"));
  const motors = new THREE.Group();
  for (const z of [-0.7, 0.7]) {
    motors.add(new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.8, 20).rotateZ(Math.PI / 2), mat.inner(PAINT.motor)).translateX(-4.6).translateY(-0.15).translateZ(z));
    g.add(rod(v(-5.0, -0.2, z), v(-6.5, -0.85, z), 0.04, mat.metal()), propeller(-6.58, -0.88, z, 0.3));
    g.add(rbox(0.45, 0.55, 0.05, mat.metal(PAINT.grey), -6.95, -0.6, z));
  }
  g.add(inner(motors, "전기 모터 2기"));
  return g;
}

/** 모르는 배: 기본 선체 + 선실 */
function genericShip(length: number, beam: number) {
  const g = new THREE.Group();
  const p: HullParams = { length, beam, freeboard: 1.1, draft: 0.6 };
  g.add(hullMesh(p, hullPaint(PAINT.white)));
  const c = profileSolid([[-length * 0.15, 0], [length * 0.15, 0], [length * 0.1, 1.8], [-length * 0.15, 1.8]], beam * 0.7, mat.paint(PAINT.white));
  c.position.y = deckAt(p, 0);
  g.add(shell(c));
  return g;
}

const BUILDERS: Record<string, { length: number; build: () => THREE.Group }> = {
  haenyeo_support: { length: 12, build: haenyeoSupport },
  floating_shelter: { length: 8, build: floatingShelter },
  debris_drone: { length: 10, build: debrisDrone },
  wind_ctv: { length: 20, build: windCtv },
  electric_yacht: { length: 14, build: electricYacht },
};

/**
 * 도면 주요 요목(가정). 깊이 D · 흘수 T 는 모형 선형(HullParams)의 숫자와 같습니다.
 * 성능 수치(속력 · 정원 · 출력)는 지어내지 않고, 선형 · 추진 방식만 역할 설명에서 가져왔습니다.
 */
const SPECS: Record<string, { hull: string; propulsion: string; depth: number; draft: number }> = {
  haenyeo_support: { hull: "단동선 (V형 선저)", propulsion: "배터리 전기 추진", depth: 1.7, draft: 0.6 },
  floating_shelter: { hull: "부유식 쌍동 플랫폼", propulsion: "계류식 · 태양광 배터리", depth: 1.0, draft: 0.45 },
  debris_drone: { hull: "쌍동선 (무인)", propulsion: "수소연료전지 · 전기 추진", depth: 1.35, draft: 0.5 },
  wind_ctv: { hull: "수중익 쌍동선", propulsion: "수소연료전지 · 전기 추진", depth: 2.4, draft: 0.8 },
  electric_yacht: { hull: "단동선 (활주형)", propulsion: "배터리 전기 추진 2기", depth: 2.05, draft: 0.7 },
};

/** 도면 표제란 · 요목표에 쓸 정보. lengthM 이 모형 길이와 다르면 깊이 · 흘수도 같은 비율로 맞춥니다. */
export function shipSpec(slug: string, lengthM?: number | null) {
  const known = BUILDERS[slug];
  const s = SPECS[slug] ?? { hull: "단동선", propulsion: "전기 추진", depth: 1.7, draft: 0.6 };
  const k = known && lengthM ? lengthM / known.length : 1;
  const order = Object.keys(BUILDERS).indexOf(slug) + 1;
  return {
    ...s,
    depth: s.depth * k,
    draft: s.draft * k,
    drawingNo: `JJ-${String(order > 0 ? order : 9).padStart(2, "0")}-GA-001`,
  };
}

/** 이 배 종류의 모형이 따로 있는지 */
export function hasShipModel(slug: string) {
  return slug in BUILDERS;
}

/** 이름표를 띄울 자리: 이름표가 붙은 부품마다 그 부품 꼭대기 위에 빈 점을 하나씩 둡니다. */
export function addLabelAnchors(model: THREE.Object3D) {
  model.updateMatrixWorld(true);
  const labeled: THREE.Object3D[] = [];
  model.traverse((o) => o.userData.label && labeled.push(o));
  const anchors: THREE.Object3D[] = [];
  for (const o of labeled) {
    const box = new THREE.Box3().setFromObject(o);
    const a = new THREE.Object3D();
    a.position.set((box.min.x + box.max.x) / 2, box.max.y + 0.3, (box.min.z + box.max.z) / 2);
    a.userData = { labelText: o.userData.label as string, interiorLabel: Boolean(o.userData.interior) };
    anchors.push(a);
  }
  model.add(...anchors);
  return anchors;
}

/**
 * 배 모형을 만듭니다. 데이터의 가정 길이가 있으면 그 길이에 맞게 전체 크기를 맞춥니다.
 * 돌려받은 그룹의 userData.labels 에 이름표 자리 목록이 있어요. 다 쓰면 disposeShip 으로 치워 주세요.
 */
export function buildShip(slug: string, lengthM?: number | null, beamM?: number | null): THREE.Group {
  const known = BUILDERS[slug];
  const group = new THREE.Group();
  const model = known ? known.build() : genericShip(lengthM ?? 12, beamM ?? 4);
  const labels = addLabelAnchors(model);
  if (known && lengthM) model.scale.setScalar(lengthM / known.length);
  group.add(model);
  group.name = slug;
  group.userData.labels = labels;
  return group;
}

/** 모형이 쓰던 모양 · 재질을 그래픽 메모리에서 치웁니다. */
export function disposeShip(ship: THREE.Object3D) {
  ship.traverse((o) => {
    if (o instanceof THREE.Mesh || o instanceof THREE.LineSegments) {
      o.geometry.dispose();
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) m.dispose();
    }
  });
}
