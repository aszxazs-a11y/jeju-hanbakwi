"use client";

// 3D 바다 쇼룸(Three.js): 흐린 날 실사 하늘(HDRI) 아래 잔잔한 바다에 고른 배 한 척을 띄우고 천천히 돌며 보여 줍니다.
// - 햇빛 반짝임 · 거울 반사는 쓰지 않습니다(눈부시고, 내부 보기에서 반사가 조각나 화면이 갈라져 보였음).
// - 외관: 끌어서 돌려 보기, Ctrl(⌘) + 휠 · 두 손가락으로 확대(그냥 휠 · 세로 끌기는 페이지 스크롤)
// - 내부 구조: 배를 누르면(또는 버튼) 배가 물 위로 들려 올라오고, 겉을 반 잘라 안쪽 부품과 이름표를 보여 줍니다.
// 브라우저에서만 동작하므로 ShowroomView 를 통해 불러옵니다. 계산은 lib/showroom.ts, 배 모형은 lib/shipModels.ts.
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { CSS2DObject, CSS2DRenderer } from "three/examples/jsm/renderers/CSS2DRenderer.js";
import { allowTouchScroll, letPageScroll, ZOOM_HINT } from "@/lib/orbitScroll";
import { spreadLabels } from "@/lib/labelSpread";
import { makeShip } from "@/lib/shipLoader";
import { disposeShip } from "@/lib/shipModels";
import {
  bob,
  framing,
  insideView,
  pickQuality,
  qualitySettings,
  rad,
  riseOffset,
  heroDrop,
  sideShift,
  waterNormalPixels,
  type Quality,
} from "@/lib/showroom";
import type { Vessel } from "@/lib/types";

export type ShowroomMode = "outside" | "inside";

/** globals.css 의 색 토큰 값을 읽습니다(색 값은 그 파일 한 곳에만 둡니다). */
function cssColor(token: string, fallback: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(token).trim() || fallback;
}

type Tween = { fromPos: THREE.Vector3; toPos: THREE.Vector3; fromTarget: THREE.Vector3; toTarget: THREE.Vector3; start: number; dur: number };
type Stage = {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  holder: THREE.Group; // 배를 담는 상자. 배를 바꿀 때 안의 모형만 갈아 끼웁니다.
  shadowLight: THREE.DirectionalLight;
  clock: THREE.Clock;
  calm: boolean; // 사용자가 '움직임 줄이기'를 켬
  quality: Quality;
  gpuName: string;
  dirty: boolean; // 가벼운 모드: 다시 그려야 할 일이 생김
  probe: { frames: number; done: boolean }; // 배를 띄운 뒤 초당 장수 재기(한 번)
  shipLength: number;
  shipDraft: number; // 물 아래로 내려간 깊이(내부 보기에서 이만큼 들어 올림)
  shownAt: number; // 배를 띄운 시각(떠오르기 연출용)
  lift: number;
  liftGoal: number;
  tween: Tween | null;
  cut: THREE.Plane; // 내부 보기: 카메라 쪽(-z) 겉껍데기를 잘라 냄
  tags: HTMLElement[]; // 이름표 글자(겹치면 아래로 밀어 떼어 놓음)
};

/** 카메라를 부드럽게 옮기는 계획을 세웁니다(실제 이동은 그리는 반복 안에서). */
function flyTo(s: Stage, pos: THREE.Vector3, target: THREE.Vector3, dur = 1.4) {
  s.tween = { fromPos: s.camera.position.clone(), toPos: pos, fromTarget: s.controls.target.clone(), toTarget: target, start: s.clock.getElapsedTime(), dur };
}

/** 자동 회전 · 흔들림 같은 '저절로 움직임'을 써도 되는지 */
const canMove = (s: Stage) => !s.calm && qualitySettings(s.quality).motion;

/** 품질 바꾸기: 해상도 · 그림자 · 자동 회전 */
function applyQuality(s: Stage, q: Quality) {
  s.quality = q;
  const set = qualitySettings(q);
  s.renderer.setPixelRatio(Math.min(window.devicePixelRatio, set.pixelRatio));
  s.shadowLight.castShadow = set.shadows;
  if (!canMove(s)) s.controls.autoRotate = false;
  s.dirty = true;
}

/** 겹친 이름표를 아래로 밀어 떼어 놓습니다(이름표가 보이는 내부 보기에서만 일함). */
function spreadTags(s: Stage) {
  const shown = s.tags.filter((t) => t.offsetParent !== null);
  if (shown.length < 2) return;
  const before = shown.map((t) => Number(t.dataset.dy ?? 0));
  const dy = spreadLabels(
    shown.map((t, i) => {
      const r = t.getBoundingClientRect();
      return { x: r.left, y: r.top - before[i], w: r.width, h: r.height };
    }),
  );
  shown.forEach((t, i) => {
    const next = Math.round(dy[i]);
    if (next === before[i]) return;
    t.dataset.dy = String(next);
    t.style.transform = next ? `translateY(${next}px)` : "";
  });
}

/** 외관 / 내부 구조에 맞게 배의 겉 · 안 · 이름표 · 카메라를 바꿉니다. */
function applyMode(s: Stage, mode: ShowroomMode, moveCamera: boolean) {
  const inside = mode === "inside";
  s.holder.traverse((o) => {
    // 겉껍데기는 내부 보기에서 반 잘라 냄
    if (o instanceof THREE.Mesh && o.userData.shell) {
      const m = o.material as THREE.Material;
      m.clippingPlanes = inside ? [(o.userData.cut as THREE.Plane | undefined) ?? s.cut] : [];
      m.needsUpdate = true;
    }
    // 잘려 나간 쪽(카메라 쪽) 선체에 붙어 있던 등록번호 글자는 함께 숨김
    if (o.userData.hullText) o.visible = !inside || o.getWorldPosition(new THREE.Vector3()).z >= 0;
    if (o.userData.interior) o.visible = inside;
    if (o.userData.outsideOnly) o.visible = !inside; // 물거품 띠: 배를 들어 올리면 숨김
    if (o instanceof CSS2DObject) o.visible = inside;
  });
  s.liftGoal = inside ? s.shipDraft + 0.3 : 0;
  s.controls.autoRotate = !inside && canMove(s);
  s.dirty = true;
  if (!moveCamera) return;
  const f = inside ? insideView(s.shipLength, s.liftGoal) : framing(s.shipLength);
  flyTo(s, new THREE.Vector3(...f.position), new THREE.Vector3(...f.target));
}

/**
 * 배를 무대에 올리기 전에 그리기 준비(그림을 그래픽 메모리에 올리기 · 셰이더 만들기)를 미리 끝냅니다.
 * 안 하면 배가 처음 보이는 순간과 '내부 보기'를 처음 누르는 순간에 화면이 멈칫합니다.
 */
async function warmUp(s: Stage, ship: THREE.Object3D) {
  const shells: THREE.Material[] = [];
  ship.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    for (const m of [o.material].flat() as THREE.Material[]) {
      for (const v of Object.values(m)) if (v instanceof THREE.Texture) s.renderer.initTexture(v);
      if (o.userData.shell) shells.push(m);
    }
  });
  await s.renderer.compileAsync(ship, s.camera, s.scene);
  for (const m of shells) m.clippingPlanes = [s.cut]; // 내부 보기(겉을 잘라 냄)용 셰이더도 미리
  await s.renderer.compileAsync(ship, s.camera, s.scene);
  for (const m of shells) m.clippingPlanes = [];
}

/** 무대의 배를 새 모형으로 갈아 끼우고, 그 배 크기에 맞게 카메라 · 그림자 범위 · 이름표를 맞춥니다. */
function showShip(s: Stage, ship: THREE.Group, vessel: Pick<Vessel, "assumed_length_m">, mode: ShowroomMode) {
  for (const child of [...s.holder.children]) {
    s.holder.remove(child);
    child.traverse((o) => o instanceof CSS2DObject && o.element.remove());
    disposeShip(child);
  }
  ship.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  for (const anchor of ship.userData.labels as THREE.Object3D[]) {
    const tag = document.createElement("div");
    tag.className = `whitespace-nowrap rounded-pill px-2.5 py-1 text-xs font-semibold shadow ${
      anchor.userData.interiorLabel ? "bg-surface text-ink" : "bg-night/85 text-mist"
    }`;
    tag.textContent = anchor.userData.labelText;
    // 바깥 상자는 CSS2DRenderer 가 위치를 잡고, 안쪽 글자는 겹칠 때 우리가 아래로 밉니다
    const wrap = document.createElement("div");
    wrap.appendChild(tag);
    anchor.add(new CSS2DObject(wrap));
  }
  s.tags = (ship.userData.labels as THREE.Object3D[]).map((a) => (a.children[a.children.length - 1] as CSS2DObject).element.firstElementChild as HTMLElement);
  s.holder.add(ship);
  s.holder.updateMatrixWorld(true);
  // 쌍동선: 카메라 쪽 선체는 통째로 잘려 나가 안의 장비만 허공에 남으므로, 그 선체는 제 가운데에서 반만 자릅니다
  ship.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || !o.userData.shell || !(o.userData.hull || o.parent?.userData.hull)) return;
    const b = new THREE.Box3().setFromObject(o);
    if (b.max.z < -0.05) o.userData.cut = new THREE.Plane(new THREE.Vector3(0, 0, 1), -(b.min.z + b.max.z) / 2);
  });
  const bounds = new THREE.Box3().setFromObject(ship);
  s.shipLength = vessel.assumed_length_m ?? bounds.getSize(new THREE.Vector3()).x;
  s.shipDraft = Math.min(1.8, Math.max(0.3, -bounds.min.y));
  s.shownAt = s.clock.getElapsedTime();
  s.lift = 0;
  s.dirty = true;
  // 그림자 범위를 배 크기에 맞춤(너무 넓으면 그림자가 흐릿해짐)
  const half = s.shipLength * 0.75 + 2;
  const cam = s.shadowLight.shadow.camera;
  cam.left = -half;
  cam.right = half;
  cam.top = half;
  cam.bottom = -half;
  cam.near = 1;
  cam.far = 120;
  cam.updateProjectionMatrix();
  const f = framing(s.shipLength);
  if (mode !== "inside") {
    s.tween = null;
    s.camera.position.set(...f.position);
    s.controls.target.set(...f.target);
  }
  s.controls.minDistance = f.minDistance;
  s.controls.maxDistance = f.maxDistance;
  applyMode(s, mode, mode === "inside");
  s.controls.update();
}

type Props = { vessel?: Vessel; mode: ShowroomMode; onShipClick?: () => void; className?: string };

export default function Showroom({ vessel, mode, onShipClick, className = "" }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const stage = useRef<Stage | null>(null);
  const modeRef = useRef(mode);
  const clickRef = useRef(onShipClick);
  const [failed, setFailed] = useState(false);
  const [zoomHint, setZoomHint] = useState(false); // 그냥 휠을 굴리면 확대 방법을 잠깐 안내
  // 배를 불러오는 중이면 0~1(내려받은 정도), 다 띄웠으면 null
  const [progress, setProgress] = useState<number | null>(0);

  useEffect(() => {
    clickRef.current = onShipClick;
  }, [onShipClick]);

  // 무대(하늘 · 바다 · 빛 · 카메라)는 처음 한 번만 만듭니다.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true });
    } catch {
      queueMicrotask(() => setFailed(true)); // 그래픽(WebGL)을 쓸 수 없는 기기
      return;
    }
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // 그리는 장치 이름: 그래픽 가속이 꺼져 CPU 로 그리는 브라우저면 처음부터 가벼운 모드
    const gl = renderer.getContext();
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const gpuName = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
    // 해상도 배율은 품질에 따라 applyQuality 에서 정합니다(고해상도 2배는 그릴 점이 4배라 쓰지 않음).
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.9;
    renderer.localClippingEnabled = true; // 내부 보기(반 잘라 보기)
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const horizon = new THREE.Color(cssColor("--color-horizon", "#c3ccd1"));
    scene.background = horizon; // 하늘 사진을 불러오기 전까지
    scene.fog = new THREE.Fog(horizon, 120, 1400); // 먼 바다가 수평선 색으로 스며들게
    const camera = new THREE.PerspectiveCamera(38, 1, 0.3, 5000);

    // 하늘: 흐린 날 실사 사진(Poly Haven CC0). 배경이자 배를 비추는 빛(환경광)으로 씁니다.
    let sky: THREE.Texture | null = null;
    new HDRLoader().load("/textures/sky_overcast_2k.hdr", (t) => {
      t.mapping = THREE.EquirectangularReflectionMapping;
      sky = t;
      scene.background = t;
      scene.environment = t;
      scene.backgroundBlurriness = 0.02;
      if (stage.current) stage.current.dirty = true;
    });

    // 바다: 거울 반사 없이, 잔물결 무늬만 흐르는 가벼운 물. 하늘빛을 은은하게 받습니다.
    const size = 256;
    const fallback = new THREE.DataTexture(waterNormalPixels(size), size, size, THREE.RGBAFormat);
    fallback.needsUpdate = true;
    const seaMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(cssColor("--color-sea", "#0a3346")),
      roughness: 0.18,
      metalness: 0,
      normalMap: fallback,
      normalScale: new THREE.Vector2(0.35, 0.35),
      envMapIntensity: 0.75,
    });
    const tile = (t: THREE.Texture) => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(220, 220);
      t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    };
    tile(fallback);
    let ripples: THREE.Texture | null = null;
    new THREE.TextureLoader().load("/textures/waternormals.jpg", (t) => {
      tile(t);
      ripples = t;
      seaMat.normalMap = t;
      seaMat.needsUpdate = true;
      if (stage.current) stage.current.dirty = true;
    });
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), seaMat);
    sea.rotation.x = -Math.PI / 2;
    sea.receiveShadow = true;
    scene.add(sea);

    // 빛: 흐린 날처럼 고르게(하늘빛) + 위에서 부드러운 빛 하나로 배에 그림자만 살짝
    scene.add(new THREE.HemisphereLight(0xeef3f6, 0x30414b, 0.6));
    const shadowLight = new THREE.DirectionalLight(0xffffff, 0.9);
    shadowLight.position.set(12, 40, 18);
    shadowLight.castShadow = true;
    shadowLight.shadow.mapSize.set(1024, 1024); // 흐린 날의 부드러운 그림자라 이 정도면 충분
    shadowLight.shadow.bias = -0.0004;
    shadowLight.shadow.normalBias = 0.02;
    shadowLight.shadow.radius = 4;
    scene.add(shadowLight, shadowLight.target);

    const holder = new THREE.Group();
    scene.add(holder);

    // 돌려 보기: 끌어서 회전, Ctrl(⌘) + 휠 · 두 손가락으로 확대. 물 아래로는 못 내려가게 합니다.
    // 3D 위에서도 페이지가 스크롤되게: 그냥 휠 · 한 손가락 세로 끌기는 페이지로 넘깁니다(lib/orbitScroll.ts)
    let hintTimer: ReturnType<typeof setTimeout> | undefined;
    const freeWheel = letPageScroll(renderer.domElement, () => {
      setZoomHint(true);
      clearTimeout(hintTimer);
      hintTimer = setTimeout(() => setZoomHint(false), 1600);
    });
    const controls = new OrbitControls(camera, renderer.domElement);
    allowTouchScroll(renderer.domElement);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.minPolarAngle = rad(15);
    controls.maxPolarAngle = rad(86);
    controls.autoRotateSpeed = 0.5; // 켜고 끄기는 applyQuality · applyMode 에서
    let resume: ReturnType<typeof setTimeout> | undefined;
    controls.addEventListener("start", () => {
      controls.autoRotate = false;
      clearTimeout(resume);
      if (stage.current) stage.current.tween = null; // 손으로 움직이면 자동 이동 중단
    });
    controls.addEventListener("end", () => {
      clearTimeout(resume);
      const s = stage.current;
      if (s && canMove(s) && modeRef.current === "outside") resume = setTimeout(() => (controls.autoRotate = modeRef.current === "outside"), 5000);
    });

    // 이름표: 3D 위치를 따라다니는 HTML 글자
    const labels = new CSS2DRenderer();
    labels.domElement.style.position = "absolute";
    labels.domElement.style.inset = "0";
    labels.domElement.style.pointerEvents = "none";
    el.appendChild(labels.domElement);

    // 틈새 그늘은 블렌더에서 모형에 미리 구워 두었습니다(aoMap). 화면에서 매번 계산(GTAO)하면 무거워서 쓰지 않습니다.

    const fit = () => {
      const { clientWidth: w, clientHeight: h } = el;
      if (w === 0 || h === 0) return;
      renderer.setSize(w, h);
      labels.setSize(w, h);
      camera.aspect = w / h;
      // 설명 패널이 겹치는 넓은 화면에서는 그림 전체를 왼쪽으로 밀어 배가 패널에 가리지 않게 합니다.
      const shift = sideShift(w);
      const drop = heroDrop(w, h); // 제목 아래로 배를 내림
      if (shift > 0 || drop > 0) camera.setViewOffset(w, h, shift, -drop, w, h);
      else camera.clearViewOffset();
      camera.updateProjectionMatrix();
      if (stage.current) stage.current.dirty = true;
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(el);

    // 배 누르기: 끌기와 구분하려고, 누른 자리에서 거의 움직이지 않고 뗀 경우만
    const ray = new THREE.Raycaster();
    let down: { x: number; y: number } | null = null;
    const onDown = (e: PointerEvent) => (down = { x: e.clientX, y: e.clientY });
    const onUp = (e: PointerEvent) => {
      if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) return;
      const r = renderer.domElement.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
      // 면 수십만 개를 하나하나 검사하면 누를 때 멈칫하므로, 배를 감싼 상자에 닿았는지만 봅니다.
      if (holder.children.length > 0 && ray.ray.intersectsBox(new THREE.Box3().setFromObject(holder))) clickRef.current?.();
    };
    renderer.domElement.addEventListener("pointerdown", onDown);
    renderer.domElement.addEventListener("pointerup", onUp);

    const clock = new THREE.Clock();
    stage.current = {
      renderer,
      scene,
      camera,
      controls,
      holder,
      shadowLight,
      clock,
      calm,
      quality: "full",
      gpuName,
      dirty: true,
      probe: { frames: 0, done: false },
      shipLength: 12,
      shipDraft: 0.6,
      shownAt: 0,
      lift: 0,
      liftGoal: 0,
      tween: null,
      cut: new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), // z ≥ 0 만 남김 → 카메라 쪽(-z) 겉을 잘라 냄
      tags: [],
    };
    applyQuality(stage.current, pickQuality(gpuName));

    let last = 0;
    let wasMoving = false;
    renderer.setAnimationLoop(() => {
      const t = clock.getElapsedTime();
      const dt = Math.min(0.05, t - last);
      last = t;
      const s = stage.current;
      if (!s) return;
      const move = canMove(s);
      // 배를 띄우고 1.5초 뒤부터 3초 동안 초당 장수를 재서, 너무 느리면 가벼운 모드로(한 번만)
      if (!s.probe.done && s.quality === "full" && holder.children.length > 0) {
        const since = t - s.shownAt;
        if (since > 1.5) s.probe.frames++;
        if (since > 4.5) {
          s.probe.done = true;
          const q = pickQuality(s.gpuName, s.probe.frames / 3);
          if (q !== s.quality) applyQuality(s, q);
        }
      }
      // 잔물결이 천천히 흘러가게(가벼운 모드에서는 멈춤)
      const n = seaMat.normalMap;
      if (n && move) n.offset.set((t * 0.004) % 1, (t * 0.0025) % 1);
      // 흔들림 + 떠오르기 + 내부 보기 들어 올리기
      const rising = t - s.shownAt < 1.3;
      const lifting = Math.abs(s.liftGoal - s.lift) > 0.002;
      s.lift += (s.liftGoal - s.lift) * Math.min(1, dt * 2.5);
      const b = move ? bob(t, s.shipLength) : { y: 0, pitch: 0, roll: 0 };
      const calmFactor = s.liftGoal > 0 ? 0.3 : 1; // 들어 올린 동안은 덜 흔들림
      holder.position.y = b.y * calmFactor + riseOffset((t - s.shownAt) / 1.2) + s.lift;
      holder.rotation.z = b.pitch * calmFactor;
      holder.rotation.x = b.roll * calmFactor;
      const tweening = s.tween !== null;
      // 카메라 부드럽게 옮기기
      if (s.tween) {
        const k = Math.min(1, (t - s.tween.start) / s.tween.dur);
        const e = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
        camera.position.lerpVectors(s.tween.fromPos, s.tween.toPos, e);
        controls.target.lerpVectors(s.tween.fromTarget, s.tween.toTarget, e);
        if (k >= 1) s.tween = null;
      }
      const turned = controls.update(); // 끌기 · 확대 · 자동 회전 · 미끄러짐으로 카메라가 움직였으면 true
      // 가벼운 모드: 아무것도 움직이지 않으면 다시 그리지 않음(가만히 있을 때 컴퓨터가 쉬게)
      const moving = turned || rising || lifting || tweening;
      if (wasMoving && !moving) s.dirty = true; // 멈춘 순간 선명하게 한 장 더
      wasMoving = moving;
      if (!move && !s.dirty && !moving) return;
      s.dirty = false;
      // 움직이는 동안만 해상도를 낮춤(가벼운 모드). 멈추면 다음 장을 선명하게 그림
      const set = qualitySettings(s.quality);
      const ratio = Math.min(window.devicePixelRatio, moving ? set.movingPixelRatio : set.pixelRatio);
      if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio);
      renderer.render(scene, camera);
      labels.render(scene, camera);
      spreadTags(s);
    });

    return () => {
      renderer.setAnimationLoop(null);
      clearTimeout(resume);
      watch.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onDown);
      renderer.domElement.removeEventListener("pointerup", onUp);
      freeWheel();
      clearTimeout(hintTimer);
      controls.dispose();
      for (const child of [...holder.children]) disposeShip(child);
      sea.geometry.dispose();
      seaMat.dispose();
      fallback.dispose();
      ripples?.dispose();
      sky?.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      labels.domElement.remove();
      stage.current = null;
    };
  }, []);

  // 고른 배가 바뀌면 모형만 갈아 끼우고, 그 배 크기에 맞게 카메라 · 그림자 범위를 다시 맞춥니다.
  // 배 목록이 임시 데이터 → 서버 데이터로 바뀌어도 같은 배면 다시 불러오지 않도록 이름표(slug)와 치수로만 판단합니다.
  const slug = vessel?.slug;
  const length = vessel?.assumed_length_m ?? null;
  const beam = vessel?.assumed_beam_m ?? null;
  useEffect(() => {
    const s = stage.current;
    if (!s || !slug) return;
    let cancelled = false; // 불러오는 사이 다른 배를 고르면 늦게 온 모형은 버림
    const spec = { slug, assumed_length_m: length, assumed_beam_m: beam };
    queueMicrotask(() => !cancelled && setProgress(0));
    makeShip(spec, (r) => !cancelled && setProgress(r))
      .then(async (ship) => {
        await warmUp(s, ship).catch(() => undefined); // 준비에 실패해도 그냥 그리면 됨(조금 멈칫할 뿐)
        return ship;
      })
      .then((ship) => {
        if (cancelled || stage.current !== s) {
          disposeShip(ship);
          return;
        }
        showShip(s, ship, spec, modeRef.current);
        setProgress(null);
      });
    return () => {
      cancelled = true;
    };
  }, [slug, length, beam]);

  // 외관 ↔ 내부 구조
  useEffect(() => {
    modeRef.current = mode;
    const s = stage.current;
    if (s) applyMode(s, mode, true);
  }, [mode]);

  if (failed) {
    return (
      <div className={`flex items-center justify-center bg-night p-6 text-center text-sm text-mist ${className}`}>
        이 기기에서는 3D 쇼룸을 그릴 수 없어요. 오른쪽 도면에서 배를 볼 수 있어요.
      </div>
    );
  }
  return (
    <div className={`relative ${className}`}>
      <div ref={box} className="absolute inset-0" aria-label={vessel ? `${vessel.name} 3D 모형` : "3D 바다 쇼룸"} />
      {zoomHint && (
        <p role="status" className="pointer-events-none absolute inset-x-0 bottom-24 mx-auto w-fit rounded-pill bg-night/80 px-4 py-2 text-xs font-semibold text-mist backdrop-blur-md">
          {ZOOM_HINT}
        </p>
      )}
      {progress !== null && (
        <div role="status" className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="w-52 rounded-card border border-white/15 bg-night/70 px-4 py-3 text-mist backdrop-blur-md">
            <p className="flex justify-between text-xs font-semibold">
              <span>{progress < 1 ? "배를 띄우는 중" : "그리기 준비 중"}</span>
              <span className="font-mono text-primary">{Math.round(progress * 100)}%</span>
            </p>
            <div className="mt-2 h-0.5 overflow-hidden bg-white/15">
              <div className="h-full bg-primary transition-[width] duration-200" style={{ width: `${progress * 100}%` }} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
