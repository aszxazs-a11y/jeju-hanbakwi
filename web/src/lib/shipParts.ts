// 배 모형 부품 도우미: 칠(재질) · 둥근 상자 · 옆모습으로 세우는 선실 · 난간 · 기둥 · 이름표.
// 모양마다 userData 에 표시를 붙여, 쇼룸이 "내부 보기"(겉을 반 잘라 안을 보임)와 이름표를 다룰 수 있게 합니다.
//   shell: 겉껍데기(선체 · 갑판 · 선실 벽) → 내부 보기에서 반을 잘라 냄
//   interior: 안쪽 부품(배터리 · 모터 · 좌석 …) → 내부 보기에서만 보임
//   label: 이름표 글자 → 내부 보기에서 화면에 띄움
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { gunwaleLine, hullGeometry, hullLines, waterlineOutline, type HullParams } from "./hullForm";

// 모형 겉칠 색(화면 UI 색 토큰과 따로, 배 도장 색이라 여기 둡니다)
export const PAINT = {
  white: 0xdfe3e2, // 순백보다 살짝 회색: 햇빛에 하얗게 타 버리지 않게
  navy: 0x1b3352,
  antifoul: 0x8e2a25, // 배 밑 방오 도료(붉은색)
  teal: 0x0f766e,
  orange: 0xf26b1d,
  yellow: 0xf2b705,
  dark: 0x1c2430,
  grey: 0x9aa3ad,
  steel: 0xc7ccd1,
  teak: 0xb48a5a,
  solar: 0x1b2c4a,
  battery: 0x3b82f6,
  motor: 0x64748b,
  hydrogen: 0x22c55e,
  seat: 0x334155,
  water: 0x38bdf8,
};

export const mat = {
  // 도장: 반짝임(clearcoat)을 약하게. 세게 하면 햇빛을 받은 흰 선체가 눈부셔서 모양이 안 보입니다.
  paint: (color: number) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.5, clearcoat: 0.15, clearcoatRoughness: 0.5 }),
  matte: (color: number) => new THREE.MeshStandardMaterial({ color, roughness: 0.8 }),
  metal: (color = PAINT.steel) => new THREE.MeshStandardMaterial({ color, roughness: 0.22, metalness: 0.9 }),
  // 유리: 하늘을 너무 세게 비추면 하얗게 보여 창이 사라지므로 반사를 줄여 어두운 창으로
  glass: () => new THREE.MeshPhysicalMaterial({ color: 0x0b1520, roughness: 0.12, metalness: 0, clearcoat: 0.4, envMapIntensity: 0.35 }),
  solar: () => new THREE.MeshPhysicalMaterial({ color: PAINT.solar, roughness: 0.15, metalness: 0.6, clearcoat: 1 }),
  glow: (color: number) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.6 }),
  /** 내부 부품: 잘 보이게 살짝 빛나는 색 */
  inner: (color: number) => new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.2, emissive: color, emissiveIntensity: 0.18 }),
};

/**
 * 선체 칠: 높이(y)에 따라 배 밑(방오) · 수선 띠 · 옆면 색을 나눠 칠합니다.
 * 셰이더에 몇 줄을 끼워 넣어 경계를 또렷하게 만듭니다(꼭짓점 색으로 칠하면 경계가 번짐).
 */
export function hullPaint(top: number, bottom = PAINT.antifoul, stripe = PAINT.navy, stripeFrom = 0.06, stripeTo = 0.24) {
  const m = mat.paint(top);
  m.side = THREE.DoubleSide; // 내부 보기에서 잘린 단면 안쪽도 보이게
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uBottom = { value: new THREE.Color(bottom) };
    shader.uniforms.uStripe = { value: new THREE.Color(stripe) };
    shader.uniforms.uBand = { value: new THREE.Vector2(stripeFrom, stripeTo) };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying float vHullY;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvHullY = position.y;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vHullY;\nuniform vec3 uBottom;\nuniform vec3 uStripe;\nuniform vec2 uBand;")
      .replace(
        "#include <color_fragment>",
        "#include <color_fragment>\nif (vHullY < uBand.x) diffuseColor.rgb = uBottom; else if (vHullY < uBand.y) diffuseColor.rgb = uStripe;",
      );
  };
  return m;
}

/** 표시 붙이기 */
export function shell<T extends THREE.Object3D>(o: T): T {
  o.traverse((c) => {
    c.userData.shell = true;
    if (c instanceof THREE.Mesh) (c.material as THREE.Material).side = THREE.DoubleSide;
  });
  return o;
}
export function inner<T extends THREE.Object3D>(o: T, label?: string): T {
  o.traverse((c) => (c.userData.interior = true));
  if (label) o.userData.label = label;
  return o;
}
export function named<T extends THREE.Object3D>(o: T, label: string): T {
  o.userData.label = label;
  return o;
}

/** 모서리가 둥근 상자. (x, y, z) 는 상자 가운데 */
export function rbox(w: number, h: number, d: number, material: THREE.Material, x = 0, y = 0, z = 0, r = 0.05) {
  const radius = Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3);
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.max(radius, 0.001)), material);
  m.position.set(x, y, z);
  return m;
}

/** 두 점을 잇는 원기둥(난간 · 기둥 · 사다리) */
export function rod(a: THREE.Vector3, b: THREE.Vector3, r: number, material: THREE.Material) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, dir.length(), 10), material);
  m.position.copy(a).addScaledVector(dir, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return m;
}
export const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** 옆에서 본 모양 [x, y] 을 폭(width) 방향으로 세운 덩어리(선실 · 조타실) */
export function profileSolid(points: [number, number][], width: number, material: THREE.Material, bevel = 0.06) {
  const s = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: width - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3 });
  g.translate(0, 0, -(width - bevel * 2) / 2);
  return new THREE.Mesh(g, material);
}

/**
 * 갑판 널판 무늬 픽셀(1m 무늬 한 장): 널판 8줄, 사이에 검은 줄눈, 널판마다 색을 살짝 다르게.
 * 화면 없이 만들 수 있게 숫자로 직접 칠합니다.
 */
export function plankPixels(width = 16, height = 256, planks = 8): Uint8Array {
  const data = new Uint8Array(width * height * 4);
  const plankH = height / planks;
  for (let y = 0; y < height; y++) {
    const k = Math.floor(y / plankH);
    const seam = y % plankH < 2;
    const tone = 0.9 + 0.1 * Math.sin(k * 12.9898);
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const grain = 0.96 + 0.04 * Math.sin((x + k * 7) * 1.7 + y * 0.05);
      const f = seam ? 0.25 : tone * grain;
      data[i] = Math.round(180 * f);
      data[i + 1] = Math.round(138 * f);
      data[i + 2] = Math.round(90 * f);
      data[i + 3] = 255;
    }
  }
  return data;
}

/** 갑판 재질: 티크 널판(레저선 · 쉼터) 또는 미끄럼 방지 회색(작업선) */
export function deckMaterial(kind: "teak" | "nonskid") {
  if (kind === "nonskid") return new THREE.MeshStandardMaterial({ color: 0xb9bfc4, roughness: 0.95 });
  const tex = new THREE.DataTexture(plankPixels(), 16, 256, THREE.RGBAFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 });
}

/** 방현재: 갑판 가장자리 바로 아래를 따라 두른 고무 띠(부딪힘 방지). 실제 배 느낌을 크게 살립니다. */
function rubRail(p: HullParams) {
  const g = new THREE.Group();
  const r = 0.035 + p.length * 0.002;
  const m = new THREE.MeshStandardMaterial({ color: 0x2a2f36, roughness: 0.7 });
  for (const side of [1, -1]) {
    const pts = gunwaleLine(p).map(([x, y, z]) => new THREE.Vector3(x, y - r * 1.4, side * (z + r * 0.6)));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, r, 8), m));
  }
  return g;
}

/** 계선주(밧줄을 감는 쇠붙이): 앞 · 가운데 · 뒤, 양쪽 */
function cleats(p: HullParams) {
  const g = new THREE.Group();
  const line = gunwaleLine(p, 20);
  for (const i of [2, 10, 16]) {
    const [x, y, z] = line[i];
    for (const side of [1, -1]) {
      const c = new THREE.Group();
      c.add(rbox(0.32, 0.05, 0.07, mat.metal(), 0, 0.09, 0, 0.02));
      c.add(rbox(0.08, 0.09, 0.07, mat.metal(), 0, 0.04, 0, 0.02));
      c.position.set(x, y, side * Math.max(0.05, z - 0.18));
      g.add(c);
    }
  }
  return g;
}

/** 물에 닿는 곳의 흰 물거품 띠(안쪽 진하게 → 바깥 투명). 배를 들어 올리는 내부 보기에서는 숨깁니다. */
function foamRing(p: HullParams) {
  const out = waterlineOutline(p);
  if (out.length < 2) return new THREE.Group();
  const w = 0.25 + p.beam * 0.08;
  const pos: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  for (const side of [1, -1]) {
    const base = pos.length / 3;
    out.forEach(([x, z], i) => {
      const bowPush = i === out.length - 1 ? w * 0.8 : 0;
      pos.push(x, 0.02, side * (z + 0.02), x + bowPush, 0.02, side * (z + w));
      col.push(1, 1, 1, 0.55, 1, 1, 1, 0);
    });
    for (let i = 0; i < out.length - 1; i++) {
      const a = base + i * 2;
      idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 4));
  geo.setIndex(idx);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  m.userData.outsideOnly = true;
  m.userData.noDrawing = true;
  return m;
}

/** 선체(곡면 + 갑판 + 방현재 + 계선주 + 물거품). 도면용 선을 userData.hullLines 에 담아 둡니다. */
export function hullMesh(p: HullParams, paint: THREE.Material, deck: "teak" | "nonskid" | THREE.Material = "nonskid") {
  const g = new THREE.Group();
  const geo = hullGeometry(p);
  const h = new THREE.Mesh(geo.hull, paint);
  h.userData.hullLines = hullLines(p);
  g.add(h, new THREE.Mesh(geo.deck, typeof deck === "string" ? deckMaterial(deck) : deck), rubRail(p));
  shell(g);
  g.add(cleats(p), foamRing(p));
  return g;
}

/** 창틀: 창 띠 위에 세로 기둥을 양쪽 옆면에 세웁니다(창이 한 장짜리 띠로 보이지 않게) */
export function mullions(xs: number[], y0: number, y1: number, zAbs: number, color = 0x3a424c) {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.4 });
  for (const x of xs) for (const s of [1, -1]) g.add(rbox(0.07, y1 - y0, 0.04, m, x, (y0 + y1) / 2, s * zAbs, 0.01));
  return shell(g);
}

/** 갑판 가장자리를 따라가는 난간. path 는 [x, z] 점들 */
export function railing(path: [number, number][], yAt: (x: number) => number, height = 0.85, material: THREE.Material = mat.metal()) {
  const g = new THREE.Group();
  for (let i = 0; i < path.length; i++) {
    const [x, z] = path[i];
    const y = yAt(x);
    g.add(rod(v(x, y, z), v(x, y + height, z), 0.022, material));
    if (i > 0) {
      const [px, pz] = path[i - 1];
      g.add(rod(v(px, yAt(px) + height, pz), v(x, y + height, z), 0.025, material));
      g.add(rod(v(px, yAt(px) + height * 0.5, pz), v(x, y + height * 0.5, z), 0.015, material));
    }
  }
  return g;
}

/** 프로펠러(날개 4장) — 내부 보기에서 배를 들어 올리면 보입니다 */
export function propeller(x: number, y: number, z: number, r: number) {
  const g = new THREE.Group();
  const m = mat.metal(0xd4a017);
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(r * 0.18, r * 0.18, r * 0.5, 12).rotateZ(Math.PI / 2), m));
  for (let i = 0; i < 4; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(r * 0.12, r, r * 0.42), m);
    blade.position.y = r * 0.5;
    const holder = new THREE.Group();
    holder.add(blade);
    holder.rotation.x = (i * Math.PI) / 2;
    blade.rotation.y = 0.5;
    g.add(holder);
  }
  g.position.set(x, y, z);
  return g;
}

/** 구명 튜브 */
export function lifeRing(x: number, y: number, z: number, facing: "z" | "x" = "z") {
  const m = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.08, 12, 28), mat.paint(PAINT.orange));
  m.position.set(x, y, z);
  if (facing === "x") m.rotation.y = Math.PI / 2;
  return m;
}

/** 항해등 */
export function navLight(x: number, y: number, z: number, color: number) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 8), mat.glow(color));
  m.position.set(x, y, z);
  return m;
}

/** 수평으로 누운 탱크(수소 등) */
export function tank(len: number, r: number, material: THREE.Material, x: number, y: number, z: number, axis: "x" | "z" = "x") {
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len - 2 * r, 8, 18), material);
  if (axis === "x") m.rotation.z = Math.PI / 2;
  else m.rotation.x = Math.PI / 2;
  m.position.set(x, y, z);
  return m;
}
