// 배 5종의 "개념 설계 모형". 선체는 선체 곡면 생성기(hullForm)로, 위 구조와 부품은 shipParts 로 조립합니다.
// 안쪽 부품(배터리 · 모터 · 연료전지 · 좌석 …)은 역할 설명에 나온 것만 개념적으로 배치했어요. (학습용 · 트윈쉽스의 실제 설계 아님)
// 좌표: x = 길이(+x 뱃머리), y = 위(물 높이 0), z = 폭(+z 우현). 단위 미터.
import * as THREE from "three";
import { deckAt, hullLines, sectionPoints, sAt, type HullParams } from "./hullForm";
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

// ── 1. 해녀작업지원선 (열린 갑판 + 긴 차양 지붕 + 튜브 방현재) ───────────
// 블렌더 모형을 못 불러올 때 쓰는 간단한 모형. 구성은 블렌더 모형과 같습니다.
function haenyeoSupport() {
  const g = new THREE.Group();
  const p = HULLS.haenyeo_support;
  const deck = (x: number) => deckAt(p, x);
  const stern = -p.length / 2;
  g.add(hullMesh(p, hullPaint(PAINT.white, 0x2f9a4e, PAINT.white, 0.62, 0.64)));

  // 튜브 방현재: 갑판 가장자리를 두르는 주황 튜브(가운데 옆 승하선 자리는 끊김)
  const collar = new THREE.Group();
  const orange = mat.paint(PAINT.orange);
  const side = (x0: number, x1: number, s: number) =>
    Array.from({ length: 16 }, (_, i) => {
      const x = x0 + ((x1 - x0) * i) / 15;
      return v(x, deck(x) - 0.2, s * (gunwale(p, x) + 0.11));
    });
  const tip = p.length / 2;
  const bowArc = [...side(0.35, tip - 0.35, 1), v(tip + 0.05, deck(tip - 0.1) - 0.2, 0), ...side(0.35, tip - 0.35, -1).reverse()];
  for (const pts of [side(stern + 0.25, -0.75, 1), side(stern + 0.25, -0.75, -1), bowArc]) {
    collar.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 96, 0.24, 14), orange));
  }
  g.add(named(collar, "튜브 방현재"));

  // 차양 지붕 + 기둥 + 태양광
  const roofY = deck(0) + 2.1;
  const roof = new THREE.Group();
  roof.add(rbox(9.3, 0.1, 3.6, mat.paint(PAINT.white), (stern + 0.7 + 3.95) / 2, roofY, 0));
  for (let i = 0; i < 7; i++) for (const z of [-0.82, 0.82]) roof.add(rbox(1.12, 0.03, 1.44, mat.solar(), stern + 1.45 + i * 1.22, roofY + 0.07, z, 0.005));
  g.add(shell(named(roof, "태양광 지붕")));
  for (const x of [stern + 1.0, -2.3, 0.8, 3.55]) {
    const z = Math.min(1.62, gunwale(p, x) - 0.28);
    for (const s of [-1, 1]) g.add(rod(v(x, deck(x), s * z), v(x, roofY, s * z), 0.045, mat.metal()));
  }
  g.add(rod(v(3.3, roofY, 0), v(3.3, roofY + 1.3, 0), 0.045, mat.metal()), navLight(3.3, roofY + 1.4, 0, 0xffffff));

  // 조타대(앞 가운데) · 가운데 긴 의자 · 뒤 쉼터 상자
  const helm = new THREE.Group();
  helm.add(profileSolid([[-0.45, 0], [0.45, 0], [0.45, 0.62], [0.05, 1.02], [-0.45, 1.02]], 1.05, mat.paint(PAINT.white)));
  helm.position.set(3.0, deck(3.0), 0);
  g.add(named(helm, "조타대"));
  const bench = new THREE.Group();
  bench.add(rbox(5.0, 0.42, 1.3, mat.paint(PAINT.white), -0.8, deck(-0.8) + 0.21, 0));
  for (const z of [-0.36, 0.36]) bench.add(rbox(4.9, 0.1, 0.56, mat.matte(0xe9762b), -0.8, deck(-0.8) + 0.47, z));
  bench.add(rbox(4.8, 0.5, 0.16, mat.matte(0xe9762b), -0.8, deck(-0.8) + 0.77, 0));
  g.add(named(bench, "해녀 좌석"));
  g.add(shell(rbox(1.7, 1.85, 2.7, mat.paint(PAINT.white), stern + 1.7, deck(stern + 1.7) + 0.93, 0, 0.08)));
  g.add(lifeRing(stern + 2.61, deck(stern + 1.7) + 1.25, -0.6, "x"));

  // 옆 승하선 발판 · 선미 승하선 플랫폼(세워 둔 사다리) · 뱃머리 난간
  const sideStep = new THREE.Group();
  for (const s of [-1, 1]) sideStep.add(rbox(0.95, 0.06, 0.42, mat.metal(PAINT.grey), -0.2, 0.32, s * (gunwale(p, -0.2) + 0.24)));
  g.add(named(sideStep, "옆 승하선 발판"));
  const plat = new THREE.Group();
  plat.add(rbox(0.95, 0.09, 3.2, mat.matte(PAINT.teak), stern - 0.42, 0.36, 0));
  for (const z of [-0.3, 0.3]) plat.add(rod(v(stern - 0.8, -1.05, z), v(stern - 0.8, 2.15, z), 0.025, mat.metal()));
  for (let i = 0; i < 9; i++) plat.add(rod(v(stern - 0.8, -0.85 + i * 0.36, -0.3), v(stern - 0.8, -0.85 + i * 0.36, 0.3), 0.018, mat.metal()));
  g.add(named(plat, "선미 승하선 플랫폼"));
  g.add(railing(bowRailPath(p, 3.9), deck, 0.75));

  // 안쪽
  g.add(inner(rbox(2.4, 0.42, 1.5, mat.inner(PAINT.battery), 0.3, -0.08, 0), "배터리 팩"));
  const motor = new THREE.Group();
  motor.add(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.9, 20).rotateZ(Math.PI / 2), mat.inner(PAINT.motor)));
  motor.position.set(-3.7, -0.1, 0);
  g.add(inner(motor, "전기 추진 모터"));
  g.add(rod(v(-4.15, -0.18, 0), v(-5.55, -0.78, 0), 0.04, mat.metal()));
  g.add(propeller(-5.62, -0.8, 0, 0.32), rbox(0.5, 0.6, 0.05, mat.metal(PAINT.grey), -5.95, -0.55, 0));
  const rest = new THREE.Group();
  rest.add(rbox(1.2, 0.42, 0.5, mat.inner(PAINT.seat), stern + 1.7, deck(stern + 1.7) + 0.21, -0.95));
  rest.add(rbox(0.22, 0.6, 0.5, mat.inner(PAINT.orange), stern + 1.05, deck(stern + 1.7) + 0.6, 0.6));
  g.add(inner(rest, "온열 쉼터"));
  const tankMat = mat.inner(PAINT.water);
  tankMat.transparent = true;
  tankMat.opacity = 0.75;
  g.add(inner(rbox(1.3, 0.55, 1.2, tankMat, -2.2, deck(-2.2) - 0.45, 0), "어획물 수조"));
  return g;
}

// ── 2. 해상 부유 쉼터 (원형) ─────────────────────────────
// 블렌더 모형을 못 불러올 때 쓰는 간단한 모형. 구성(부력 링 · 원통 유리 선실 · 원형 태양광 지붕)은 블렌더 모형과 같습니다.
function floatingShelter() {
  const g = new THREE.Group();
  const p = HULLS.floating_shelter;
  const R = p.beam / 2;
  const top = p.freeboard;
  const ring = (r: number, tube: number, y: number, material: THREE.Material) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 16, 96), material);
    m.rotation.x = Math.PI / 2;
    m.position.y = y;
    return m;
  };
  // 부력 몸통(도면 선형과 같은 지름 · 깊이) + 갑판
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(R, R, top + p.draft, 64), mat.paint(0x3a434b));
  drum.position.y = (top - p.draft) / 2;
  drum.userData.hullLines = hullLines(p);
  g.add(shell(drum));
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.05, R - 0.05, 0.04, 64), deckMaterial("nonskid"));
  deck.position.y = top;
  g.add(shell(deck));
  g.add(named(ring(R + 0.2, 0.3, 0.12, mat.paint(PAINT.orange)), "부력 링 (공기실)"));

  // 원통 유리 선실 + 받침(LED 띠) + 넓은 원형 지붕(주황 테두리 · 태양광)
  const house = new THREE.Group();
  const Rc = 1.95;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(Rc + 0.05, Rc + 0.05, 0.38, 64), mat.matte(0x2e353d));
  base.position.y = top + 0.19;
  const led = new THREE.Mesh(new THREE.CylinderGeometry(Rc + 0.06, Rc + 0.06, 0.2, 64, 1, true), mat.glow(0x2bbf63));
  led.position.y = top + 0.19;
  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(Rc, Rc, 1.62, 64, 1, true),
    new THREE.MeshPhysicalMaterial({ color: 0x9db7c2, roughness: 0.05, transparent: true, opacity: 0.3, side: THREE.DoubleSide }),
  );
  glass.position.y = top + 1.19;
  house.add(base, led, glass);
  for (let k = 0; k < 12; k++) {
    const a = ((15 + k * 30) * Math.PI) / 180;
    house.add(rbox(0.09, 1.62, 0.07, mat.matte(0x2e353d), Math.cos(a) * Rc, top + 1.19, -Math.sin(a) * Rc, 0.01));
  }
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.24, R + 0.24, 0.22, 64), mat.paint(PAINT.orange));
  roof.position.y = top + 2.25;
  const roofTop = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.12, R + 0.12, 0.02, 64), mat.paint(PAINT.white));
  roofTop.position.y = top + 2.37;
  house.add(roof, roofTop);
  g.add(shell(house));
  const solar = new THREE.Group();
  for (const [r, n] of [[0.95, 6], [1.75, 11], [2.55, 16]] as const) {
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2;
      const panel = rbox(0.7, 0.03, 0.9, mat.solar(), Math.cos(a) * r, top + 2.4, -Math.sin(a) * r, 0.005);
      panel.rotation.y = a;
      solar.add(panel);
    }
  }
  g.add(shell(named(solar, "태양광 지붕")));

  // 난간(사다리 쪽만 터 둠) · 사다리 · 구명환 · 조업 알림등
  const path: [number, number][] = [];
  for (let d = 14; d <= 346; d += 12) path.push([Math.cos((d * Math.PI) / 180) * (R - 0.14), -Math.sin((d * Math.PI) / 180) * (R - 0.14)]);
  g.add(railing(path, () => top, 0.95));
  const ladder = new THREE.Group();
  for (const z of [-0.25, 0.25]) ladder.add(rod(v(R + 0.6, -1, z), v(R + 0.6, top + 0.9, z), 0.024, mat.metal()));
  for (const y of [-0.85, -0.55, -0.25, 0.05, 0.35]) ladder.add(rod(v(R + 0.6, y, -0.25), v(R + 0.6, y, 0.25), 0.02, mat.metal()));
  g.add(named(ladder, "승하선 사다리"));
  g.add(lifeRing(Math.cos(1.2) * (R - 0.1), top + 0.6, -Math.sin(1.2) * (R - 0.1), "x"));
  const mast = new THREE.Group();
  mast.add(rod(v(0, top + 2.4, 0), v(0, top + 3.8, 0), 0.045, mat.metal()));
  mast.add(navLight(0, top + 3.6, 0, PAINT.orange));
  g.add(named(mast, "조업 알림등"));

  // 안쪽: 둥근 벤치 · 온열기 · 구급함, 갑판 아래 배터리 · 식수 탱크
  const rest = new THREE.Group();
  for (let k = 0; k < 9; k++) {
    const a = ((40 + (k * 280) / 8) * Math.PI) / 180;
    rest.add(rbox(0.44, 0.45, 0.56, mat.inner(PAINT.seat), Math.cos(a) * (Rc - 0.32), top + 0.23, -Math.sin(a) * (Rc - 0.32)));
  }
  g.add(inner(rest, "휴게실"));
  g.add(inner(rbox(0.16, 0.55, 0.6, mat.inner(0xf97316), -(Rc - 0.15), top + 0.95, 0), "온열기"));
  g.add(inner(rbox(0.46, 0.38, 0.16, mat.inner(0xef4444), -1.3, top + 1.4, -1.3), "구급함"));
  g.add(inner(rbox(2.0, 0.34, 0.7, mat.inner(PAINT.battery), -0.6, -0.05, 0.9), "태양광 배터리"));
  g.add(inner(tank(1.1, 0.32, mat.inner(0x7dd3fc), 0.9, -0.05, -0.9), "식수 탱크"));
  return g;
}

// ── 3. 부유물 수거 무인선 (쌍동선 · 사람이 타지 않음) ───────────────────────
// 블렌더 모형을 못 불러올 때 쓰는 간단한 모형. 구성(경사 컨베이어 · 상부 구조 + 센서 마스트 · 유리벽 수거함)은 블렌더 모형과 같습니다.
function debrisDrone() {
  const g = new THREE.Group();
  const p = HULLS.debris_drone;
  const off = p.spacing ?? 1.85; // 선체 간격은 hulls.json 한 곳에서(도면 계산도 같은 값)
  for (const z of [-off, off]) {
    const h = hullMesh(p, hullPaint(0xd3d8db, 0x3a4249, 0x13a89a, 0.55, 0.66), "nonskid");
    h.position.z = z;
    g.add(h);
    // 추진 포드(선체 아래 매단 전기 모터 + 프로펠러)
    g.add(tank(1.2, 0.19, mat.metal(PAINT.grey), -4.25, -0.62, z), propeller(-4.95, -0.62, z, 0.27));
  }
  const Y = 1.15; // 가로 갑판 윗면
  const dark = mat.paint(0x3a4249);
  const light = mat.paint(0xd3d8db);
  g.add(shell(profileSolid([[-5.0, 0], [0.7, 0], [1.05, 0.3], [1.05, 0.45], [-5.0, 0.45]], 2 * off, light)).translateY(Y - 0.45));
  g.add(shell(rbox(6.0, 0.04, 4.95, mat.matte(0xb4bbc0), -1.98, Y + 0.02, 0, 0.01)));

  // 경사 컨베이어: 두 선체 사이 물속에서 상부 구조 앞 구멍까지
  const [bx0, by0, bx1, by1] = [4.35, -0.35, 0.35, Y + 1.25];
  const blen = Math.hypot(bx0 - bx1, by1 - by0);
  const belt = new THREE.Group();
  belt.add(rbox(blen, 0.06, 1.7, mat.matte(PAINT.dark)));
  for (let i = 0; i < 15; i++) belt.add(rbox(0.04, 0.09, 1.64, mat.metal(), -blen / 2 + 0.16 + i * 0.32, 0.07, 0, 0.01));
  for (const s of [-1, 1]) belt.add(rbox(blen + 0.1, 0.62, 0.06, light, 0, 0.2, s * 0.95, 0.015));
  const junk = [0x7dd3fc, 0xf1f5f9, PAINT.orange, 0x4caf6a, 0xb83227].map((c) => mat.paint(c));
  for (let i = 0; i < 40; i++) {
    // 쓰레기 자리를 고정된 수식으로(새로 그릴 때마다 바뀌지 않게)
    const t = (i * 0.618) % 1;
    belt.add(rbox(0.22, 0.08, 0.12, junk[i % junk.length], -blen / 2 + 0.5 + t * (blen - 0.9), 0.09, Math.sin(i * 2.3) * 0.7, 0.03));
  }
  belt.position.set((bx0 + bx1) / 2, (by0 + by1) / 2, 0);
  belt.rotation.z = -Math.atan((by1 - by0) / (bx0 - bx1));
  g.add(named(belt, "수거 컨베이어"));

  // 상부 구조(앞에 컨베이어가 들어가는 구멍) · 지붕판 · 센서 마스트
  const house = new THREE.Group();
  house.add(profileSolid([[-1.6, 0], [0.5, 0], [0.5, 1.15], [0.65, 2.0], [-1.6, 2.0]], 3.1, light));
  for (const s of [-1, 1]) house.add(profileSolid([[0.5, 0], [1.1, 0], [1.1, 1.15], [0.65, 2.0], [0.5, 2.0]], 0.5, light).translateZ(s * 1.3));
  for (const s of [-1, 1]) house.add(rbox(2.0, 0.55, 0.02, mat.glass(), -0.5, 1.45, s * 1.56, 0.005), rbox(2.6, 0.09, 0.02, mat.paint(0x13a89a), -0.25, 0.3, s * 1.56, 0.005));
  house.add(rbox(3.2, 0.1, 3.5, light, -0.15, 2.07, 0, 0.03));
  house.position.y = Y;
  g.add(shell(house));
  const sensor = new THREE.Group();
  const my = Y + 2.12;
  sensor.add(rbox(0.7, 0.35, 0.7, dark, -0.4, my + 0.17, 0, 0.04));
  sensor.add(rod(v(-0.4, my, 0), v(-0.4, my + 2.4, 0), 0.08, mat.metal()));
  sensor.add(rbox(1.6, 0.08, 0.18, mat.matte(PAINT.dark), -0.4, my + 1.05, 0, 0.02));
  sensor.add(rbox(0.12, 0.08, 1.3, dark, -0.4, my + 1.65, 0, 0.01));
  sensor.add(navLight(-0.4, my + 2.1, 0, 0x22d3c5));
  g.add(named(sensor, "자율운항 센서"));
  g.add(navLight(-0.4, my + 2.48, 0, 0xffffff), navLight(0.9, Y + 1.25, 1.59, 0x22c55e), navLight(0.9, Y + 1.25, -1.59, 0xef4444));

  // 유리벽 수거함(뒤 우현): 수거통 6개가 밖에서 보임
  const hop = new THREE.Group();
  hop.add(rbox(3.05, 1.65, 2.3, mat.glass(), -3.125, Y + 0.87, 1.2, 0.01));
  hop.add(rbox(3.25, 0.1, 2.5, light, -3.125, Y + 1.8, 1.2, 0.03));
  for (const x of [-4.15, -3.13, -2.11]) for (const z of [0.62, 1.78]) hop.add(rbox(0.86, 0.9, 0.9, mat.matte(0x2f5d4a), x, Y + 0.53, z, 0.02));
  g.add(named(hop, "수거함 (유리벽)"));

  // 수소 탱크(뒤 좌현) · 난간
  const tanks = new THREE.Group();
  for (const z of [-0.75, -1.7]) tanks.add(tank(2.6, 0.33, mat.paint(0xe8eef2), -3.2, Y + 0.48, z));
  g.add(named(tanks, "수소 탱크"));
  const edge = (x: number) => (x < 1.05 ? 2.45 : off + gunwale(p, x) - 0.12);
  const xs = [3.9, 3.0, 2.1, 1.2, 0.2, -0.9, -2.0, -3.1, -4.2, -4.9];
  const path: [number, number][] = [...xs.map((x) => [x, edge(x)] as [number, number]), [-4.9, 0], ...[...xs].reverse().map((x) => [x, -edge(x)] as [number, number])];
  g.add(railing(path, (x) => (x < 1.05 ? Y : deckAt(p, x)), 1.0));

  // V자 유도 펜스(물에 뜬 노란 관) — 도면에는 안 그림
  const fence = new THREE.Group();
  for (const s of [-1, 1]) {
    const pts = [v(4.7, 0.05, s * 1.0), v(5.6, 0.05, s * 1.7), v(6.3, 0.05, s * 2.2)]; // 대체 모형은 짧게(배 길이 비교 테스트 범위 안)
    fence.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.13, 10), mat.paint(PAINT.yellow)));
  }
  fence.traverse((c) => (c.userData.noDrawing = true));
  g.add(named(fence, "유도 펜스"));

  // 안쪽
  g.add(inner(rbox(2.0, 0.45, 0.6, mat.inner(PAINT.hydrogen), -2.6, 0.35, off), "수소 연료전지"));
  g.add(inner(rbox(2.0, 0.42, 0.6, mat.inner(PAINT.battery), -2.6, 0.35, -off), "배터리"));
  g.add(inner(rbox(0.5, 1.4, 1.2, mat.inner(PAINT.motor), -1.2, Y + 0.7, -0.68), "자율운항 제어기"));
  return g;
}

// ── 4. 해상풍력 인력이송선 (수소 수중익 쌍동선) ────────────────
// 블렌더 모형을 못 불러올 때 쓰는 간단한 모형. 구성(짙은 회색 + 청록, 앞쪽 높은 조타실, 창 너머 수소 탱크, 네모난 선수 방현재)은 같습니다.
function windCtv() {
  const g = new THREE.Group();
  const p = HULLS.wind_ctv;
  const lift = 1.5; // 수중익이 선체를 물 위로 들어 올린 높이
  const off = p.spacing ?? 2.35;
  for (const z of [-off, off]) {
    const h = hullMesh(p, hullPaint(0x3a4249, 0x171b20, 0x13a89a, 0.95, 1.12), "nonskid");
    h.position.set(0, lift, z);
    g.add(h);
  }
  const Y = lift + 1.7; // 가로 갑판 윗면
  const dark = mat.paint(0x3a4249);
  const light = mat.paint(0xd3d8db);
  g.add(shell(profileSolid([[-9.4, 0], [8.0, 0], [9.0, 0.42], [9.0, 0.6], [-9.4, 0.6]], 7.0, dark)).translateY(Y - 0.6));

  // 객실(뒤 칸 = 수소 탱크 저장실) + 앞쪽 높은 조타실
  const cabin = new THREE.Group();
  cabin.add(profileSolid([[-3.8, 0], [4.6, 0], [4.6, 0.75], [3.5, 2.4], [-3.8, 2.4]], 6.4, light));
  cabin.add(rbox(3.2, 1.3, 6.44, mat.glass(), 1.5, 1.5, 0, 0.01));
  cabin.add(profileSolid([[0.7, 2.4], [4.0, 2.4], [4.0, 2.75], [3.55, 3.9], [0.7, 3.9]], 4.6, light));
  cabin.add(rbox(3.0, 0.8, 4.64, mat.glass(), 2.2, 3.3, 0, 0.01));
  cabin.add(rbox(3.8, 0.12, 4.9, dark, 2.6, 3.96, 0));
  cabin.position.y = Y;
  g.add(shell(cabin));
  for (const s of [-1, 1]) g.add(shell(rbox(7.2, 0.16, 0.02, mat.paint(0x13a89a), 0.6, Y + 0.38, s * 3.21, 0.005)));
  g.add(rod(v(1.8, Y + 4.0, 0), v(1.8, Y + 5.6, 0), 0.06, mat.metal()), navLight(1.8, Y + 5.7, 0, 0xffffff));
  g.add(navLight(3.7, Y + 3.0, 2.35, 0x22c55e), navLight(3.7, Y + 3.0, -2.35, 0xef4444));
  const tanks = new THREE.Group();
  for (const s of [-1, 1]) for (const y of [0.95, 1.62]) tanks.add(tank(3.0, 0.3, mat.paint(0xe8eef2), -1.95, Y + y, s * 2.55));
  g.add(named(tanks, "수소 탱크 (저장실)"));

  // 선수 방현재(배에서 가장 앞) · 뒤 갑판 난간
  g.add(named(rbox(1.0, 1.7, 6.2, mat.matte(PAINT.dark), 9.55, Y - 0.35, 0, 0.06), "선수 방현재"));
  g.add(railing([[-4.0, 3.35], [-6.5, 3.35], [-9.3, 3.35], [-9.3, 1.1], [-9.3, -1.1], [-9.3, -3.35], [-6.5, -3.35], [-4.0, -3.35]], () => Y));

  // 수중익(T자 날개) + 기둥 + 추진 포드
  const foils = new THREE.Group();
  const fm = mat.metal(0x2a3340);
  for (const [x, span] of [[5.6, 6.6], [-6.8, 6.8]] as const) {
    foils.add(rbox(1.0, 0.1, span, fm, x, -0.95, 0, 0.04));
    for (const z of [-2.35, 2.35]) foils.add(rbox(0.55, lift + 0.15, 0.1, fm, x, -0.95 + (lift + 0.15) / 2, z, 0.03));
  }
  g.add(named(foils, "수중익"));
  for (const z of [-2.35, 2.35]) g.add(tank(1.4, 0.2, mat.metal(PAINT.grey), -6.95, -0.95, z), propeller(-7.8, -0.95, z, 0.32));

  // 안쪽
  const seats = new THREE.Group();
  for (const x of [0.3, 1.2, 2.1, 3.0]) for (const z of [-2.3, -1.6, 1.6, 2.3]) seats.add(rbox(0.5, 0.9, 0.5, mat.inner(PAINT.seat), x, Y + 0.45, z));
  g.add(inner(seats, "승객석"));
  g.add(inner(rbox(0.6, 0.9, 3.4, mat.inner(PAINT.seat), 3.25, Y + 2.85, 0), "조타실"));
  g.add(inner(rbox(3.0, 0.6, 0.9, mat.inner(PAINT.hydrogen), -4.0, lift + 0.35, 2.35), "수소 연료전지"));
  g.add(inner(rbox(3.0, 0.55, 0.9, mat.inner(PAINT.battery), 1.0, lift + 0.3, 2.35), "배터리"));
  return g;
}

// ── 5. 전기추진 레저선 (하드톱 데이 크루저) ───────────────────────────
// 블렌더 모형을 못 불러올 때 쓰는 간단한 모형. 구성(앞 선베드 · 기울어진 앞유리 · 선루프 하드톱 · 선체 옆 창)은 블렌더 모형과 같습니다.
function electricYacht() {
  const g = new THREE.Group();
  const p = HULLS.electric_yacht;
  const deck = (x: number) => deckAt(p, x);
  g.add(hullMesh(p, hullPaint(PAINT.white, 0x30363c, 0x1b2026, 0.02, 0.08), "nonskid"));
  const white = mat.paint(PAINT.white);

  // 선실: 낮은 흰 벽 + 크게 두른 짙은 유리(앞은 기울어진 앞유리) + 하드톱(선루프 · 태양광) + 뒤 기둥
  const yb = deck(-1.0);
  const cabin = new THREE.Group();
  cabin.add(profileSolid([[-3.7, 0], [2.9, 0], [2.9, 0.1], [1.95, 0.46], [-3.7, 0.46]], 3.4, white, 0.06));
  cabin.add(profileSolid([[-3.5, 0.42], [2.0, 0.42], [0.65, 1.85], [-3.5, 1.85]], 3.3, mat.glass(), 0.02));
  cabin.add(profileSolid([[-4.0, 1.84], [0.95, 1.84], [0.62, 2.01], [-4.0, 2.01]], 3.6, white, 0.04));
  cabin.add(rbox(1.8, 0.03, 1.5, mat.glass(), -0.55, 2.03, 0, 0.01), rbox(1.7, 0.03, 2.9, mat.solar(), -2.85, 2.03, 0, 0.01));
  cabin.position.y = yb;
  g.add(shell(cabin));
  for (const z of [-1.62, 1.62]) g.add(shell(rbox(0.1, yb + 1.84 - deck(-3.85), 0.1, white, -3.85, (yb + 1.84 + deck(-3.85)) / 2, z, 0.03)));

  // 선체 옆 창: 가로로 긴 창 + 작은 네모 창 4개 (옆면에 딱 붙게 각 자리 반폭을 계산)
  const sideZ = (x: number, y: number) => {
    const sec = sectionPoints(p, sAt(p, x));
    for (let i = 1; i < sec.length; i++) {
      const [z0, y0] = sec[i - 1];
      const [z1, y1] = sec[i];
      if (y0 <= y && y <= y1 && y1 > y0) return z0 + ((z1 - z0) * (y - y0)) / (y1 - y0);
    }
    return sec[sec.length - 1][0];
  };
  const ports = new THREE.Group();
  for (const s of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const xa = 0.3 + i * 0.4;
      const xb = xa + 0.4;
      const [za, zb] = [sideZ(xa, 0.95), sideZ(xb, 0.95)];
      const pane = rbox(Math.hypot(0.4, zb - za) * 1.02, 0.2, 0.012, mat.glass(), (xa + xb) / 2, 0.95, s * ((za + zb) / 2 + 0.014), 0.004);
      pane.rotation.y = -s * Math.atan2(zb - za, 0.4);
      ports.add(pane);
    }
    for (let i = 0; i < 4; i++) {
      const x = -2.7 - i * 0.36;
      ports.add(rbox(0.18, 0.18, 0.012, mat.glass(), x, 1.0, s * (sideZ(x, 1.0) + 0.014), 0.004));
    }
  }
  g.add(shell(ports));

  // 앞 갑판 선베드(짙은 회색) · 뒤 콕핏(티크 바닥 · 소파 · 탁자) · 수영 발판
  const pad = mat.matte(0x2e3338);
  g.add(rbox(2.4, 0.14, 2.0, pad, 4.1, deck(4.1) + 0.08, 0, 0.06), rbox(0.32, 0.36, 2.0, pad, 2.9, deck(2.9) + 0.24, 0, 0.08));
  const cream = mat.matte(0xefe7da);
  g.add(rbox(3.1, 0.03, 3.4, mat.matte(PAINT.teak), -5.3, deck(-5.3) + 0.015, 0, 0.005));
  g.add(rbox(0.6, 0.45, 3.0, cream, -6.4, deck(-6.4) + 0.25, 0));
  for (const z of [-1.4, 1.4]) g.add(rbox(1.6, 0.45, 0.55, cream, -5.5, deck(-5.5) + 0.25, z));
  g.add(rbox(0.9, 0.05, 0.7, mat.matte(PAINT.teak), -5.3, deck(-5.3) + 0.73, 0));
  g.add(rbox(1.1, 0.1, 4.0, mat.matte(PAINT.teak), -7.5, 0.35, 0));
  g.add(navLight(-3.6, yb + 2.5, 0, 0xffffff), navLight(5.4, deck(5.4) + 0.05, 1.3, 0x22c55e), navLight(5.4, deck(5.4) + 0.05, -1.3, 0xef4444));

  // 안쪽
  const saloon = new THREE.Group();
  saloon.add(rbox(2.4, 0.45, 0.6, mat.inner(PAINT.seat), -1.6, yb + 0.23, -1.2));
  saloon.add(rbox(1.0, 0.6, 0.6, mat.inner(PAINT.teak), -1.6, yb + 0.3, -0.4));
  g.add(inner(saloon, "객실"));
  g.add(inner(rbox(0.7, 0.9, 1.0, mat.inner(PAINT.motor), 1.0, yb + 0.45, 0.9), "조타석"));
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
  floating_shelter: { length: 6, build: floatingShelter },
  debris_drone: { length: 10, build: debrisDrone },
  wind_ctv: { length: 20, build: windCtv },
  electric_yacht: { length: 14, build: electricYacht },
};

/**
 * 도면 주요 요목(가정). 깊이 D · 흘수 T 는 모형 선형(HullParams)의 숫자와 같습니다.
 * 성능 수치(속력 · 정원 · 출력)는 지어내지 않고, 선형 · 추진 방식만 역할 설명에서 가져왔습니다.
 */
const SPECS: Record<string, { hull: string; propulsion: string; depth: number; draft: number }> = {
  haenyeo_support: { hull: "단동선 (V형 선저 · 튜브 방현재)", propulsion: "배터리 전기 추진 · 태양광 지붕", depth: 1.7, draft: 0.6 },
  floating_shelter: { hull: "원형 부유식 플랫폼", propulsion: "계류식 · 태양광 배터리", depth: 1.05, draft: 0.5 },
  debris_drone: { hull: "쌍동선 (무인 · 경사 컨베이어)", propulsion: "수소연료전지 · 전기 추진 포드", depth: 1.6, draft: 0.5 },
  wind_ctv: { hull: "수중익 쌍동선", propulsion: "수소연료전지 · 전기 추진", depth: 2.4, draft: 0.8 },
  electric_yacht: { hull: "단동선 (활주형 · 하드톱)", propulsion: "배터리 전기 추진 2기 · 태양광 지붕", depth: 2.05, draft: 0.7 },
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
