"use client";

// 전기 레저관광선 구성안의 3D 화면(Three.js). 제주 바다 위에 관광선을 띄우고, 고른 구성을 바로 입혀 보여 줍니다.
// - 외관: 위층 태양광 지붕 · 승하선 방식(옆 문 / 선미 발판) · 충전구(항만 / 선박 간)는 블렌더 모형 안의 부품 묶음을 켜고 끔(lib/yacht 의 visibleOptions)
// - 실내 배치: 겉을 반투명하게 하고 위층을 걷어 낸 뒤, 객실 좌석 · 화장실 · 갑판 · 조타실 · 선체 기계 공간을 색 상자 + 이름표로 보여 줌(lib/yachtLayout)
// - 12-08 전면 교체로 색 · 장면(노을) 고르기는 지웠어요. 모형은 블렌더에서 칠한 색 그대로입니다.
// 브라우저에서만 동작하므로 YachtStudioView 를 통해 불러옵니다.
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { CSS2DObject, CSS2DRenderer } from "three/examples/jsm/renderers/CSS2DRenderer.js";
import { allowTouchScroll, letPageScroll, ZOOM_HINT } from "@/lib/orbitScroll";
import { makeShip } from "@/lib/shipLoader";
import { disposeShip } from "@/lib/shipModels";
import { framing, rad, waterNormalPixels } from "@/lib/showroom";
import { VESSEL, visibleOptions, type YachtChoice } from "@/lib/yacht";
import { layoutZones, MINOR_ZONES, ZONE_TOKENS } from "@/lib/yachtLayout";

export type StudioView = "outside" | "layout";

/** globals.css 의 색 토큰 값을 읽습니다(색 값은 그 파일 한 곳에만 둡니다). */
function cssColor(token: string, fallback = "#ffffff") {
  return getComputedStyle(document.documentElement).getPropertyValue(token).trim() || fallback;
}

type Tween = { fromPos: THREE.Vector3; toPos: THREE.Vector3; fromTarget: THREE.Vector3; toTarget: THREE.Vector3; start: number; dur: number };
type Stage = {
  renderer: THREE.WebGLRenderer;
  labels: CSS2DRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  holder: THREE.Group;
  ship: THREE.Object3D | null;
  zones: THREE.Group; // 실내 배치 구역 상자(배와 함께 흔들리게 holder 안)
  sun: THREE.DirectionalLight;
  hemi: THREE.HemisphereLight;
  seaMat: THREE.MeshPhysicalMaterial;
  sky: THREE.Texture | null;
  clock: THREE.Clock;
  tween: Tween | null;
  calm: boolean;
  lengthM: number;
  view: StudioView;
  dirty: boolean;
};

// 실내 배치 보기에서 걷어 내는 부품(위에서 내려다볼 때 구역을 가리므로): 위층 전체 · 위층 태양광 지붕
const UPPER_LABELS = new Set(["상부 갑판"]);
const UPPER_OPTIONS = new Set(["upper_roof"]);

/** 고른 구성을 모형에 입힙니다(부품 묶음 켜고 끄기). 실내 배치 보기에서는 겉껍데기를 반투명하게 하고 위층을 걷어 냄 */
function dress(ship: THREE.Object3D, choice: YachtChoice, view: StudioView) {
  const layout = view === "layout";
  const on = visibleOptions(choice);
  ship.traverse((o) => {
    if (o.userData.interior) o.visible = false; // 블렌더의 실내 가구는 쓰지 않고, 실내 배치는 구역 상자로 보여 줌
    if (UPPER_LABELS.has(o.userData.label)) o.visible = !layout;
    const opt = o.userData.option as string | undefined;
    if (opt) o.visible = on.has(opt) && !(layout && UPPER_OPTIONS.has(opt));
    if (!(o instanceof THREE.Mesh) || !o.userData.shell) return;
    // 실내 배치: 겉껍데기(선체 · 객실 벽 · 유리)를 반투명하게. prepareModel 이 겉 재질은 부품마다 복사해 두어 다른 부품에 번지지 않음
    for (const m of [o.material].flat()) {
      if (!(m instanceof THREE.MeshStandardMaterial)) continue;
      m.userData.look ??= { transparent: m.transparent, opacity: m.opacity, depthWrite: m.depthWrite };
      const look = m.userData.look as { transparent: boolean; opacity: number; depthWrite: boolean };
      const want = layout ? { transparent: true, opacity: 0.1, depthWrite: false } : look;
      if (m.transparent !== want.transparent) m.needsUpdate = true;
      Object.assign(m, want);
    }
  });
}

/** 실내 배치 구역 상자 + 이름표를 다시 만듭니다(실내 좌석을 고를 때마다). */
function buildZones(s: Stage, choice: Pick<YachtChoice, "seating">) {
  for (const child of [...s.zones.children]) {
    child.traverse((o) => {
      if (o instanceof CSS2DObject) o.element.remove();
      if (o instanceof THREE.Mesh || o instanceof THREE.LineSegments) {
        o.geometry.dispose();
        (o.material as THREE.Material).dispose();
      }
    });
    s.zones.remove(child);
  }
  // 위층 조타실은 실내 배치 보기에서 걷어 낸 위층에 있어 상자만 떠 보이고 객실 이름을 가리므로 뺌(배치도 ① 위층 평면에서 보여 줌)
  for (const z of layoutZones(choice).filter((x) => x.kind !== "helm")) {
    const size = new THREE.Vector3(z.max[0] - z.min[0], z.max[1] - z.min[1], z.max[2] - z.min[2]);
    const color = new THREE.Color(cssColor(ZONE_TOKENS[z.kind]));
    const geo = new THREE.BoxGeometry(size.x, size.y, size.z);
    const box = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.6, transparent: true, opacity: z.kind === "cabin" || z.kind === "deck" ? 0.4 : 0.92 }));
    box.position.set((z.min[0] + z.max[0]) / 2, (z.min[1] + z.max[1]) / 2, (z.min[2] + z.max[2]) / 2);
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: color.clone().multiplyScalar(0.55) }));
    // 반투명한 겉껍데기보다 나중에 그려 색이 뿌옇게 바래지 않게(겉은 깊이를 남기지 않아 구역을 가리지 않음)
    box.renderOrder = edges.renderOrder = 10;
    box.add(edges);
    s.zones.add(box);
    if (!z.label) continue; // 좌석 줄 · 탁자처럼 같은 것이 여럿이면 이름표 없이
    const tag = document.createElement("div");
    // 화장실 · 창고 · 빈 구획은 작고 옅게: 객실 · 배터리실 같은 큰 칸 이름이 먼저 읽히게
    tag.className = MINOR_ZONES.has(z.kind)
      ? "whitespace-nowrap rounded-pill bg-night/60 px-1.5 py-px text-[10px] text-mist/85"
      : "whitespace-nowrap rounded-pill bg-night/85 px-2 py-0.5 text-[11px] font-semibold text-mist shadow";
    tag.textContent = z.label;
    const anchor = new CSS2DObject(tag);
    anchor.position.set(0, size.y / 2 + 0.25, 0);
    box.add(anchor);
  }
  s.zones.visible = s.view === "layout";
  s.zones.traverse((o) => o instanceof CSS2DObject && (o.visible = s.zones.visible));
  s.dirty = true;
}

/** 카메라 자리: 외관은 쇼룸과 같은 낮은 옆모습, 실내 배치는 위에서 비스듬히 내려다봄 */
function viewPose(view: StudioView, lengthM: number) {
  if (view === "outside") {
    const f = framing(lengthM);
    return { pos: new THREE.Vector3(...f.position), target: new THREE.Vector3(...f.target) };
  }
  const d = lengthM * 1.15 + 4;
  const el = rad(55);
  const az = rad(38);
  const target = new THREE.Vector3(-0.5, 0.6, 0);
  return { pos: target.clone().add(new THREE.Vector3(d * Math.cos(el) * Math.cos(az), d * Math.sin(el), d * Math.cos(el) * Math.sin(az))), target };
}

function applyView(s: Stage, view: StudioView, choice: YachtChoice, move: boolean) {
  s.view = view;
  if (s.ship) dress(s.ship, choice, view);
  s.zones.visible = view === "layout";
  s.zones.traverse((o) => o instanceof CSS2DObject && (o.visible = s.zones.visible));
  s.controls.autoRotate = view === "outside" && !s.calm; // 이름표를 읽는 동안은 돌지 않게
  s.dirty = true;
  if (!move) return;
  const p = viewPose(view, s.lengthM);
  s.tween = { fromPos: s.camera.position.clone(), toPos: p.pos, fromTarget: s.controls.target.clone(), toTarget: p.target, start: s.clock.getElapsedTime(), dur: s.calm ? 0.01 : 1.2 };
}

/** 장면: 제주 한낮(흐린 하늘 사진 · 바다 물빛) */
function setScene(s: Stage) {
  const horizon = new THREE.Color(cssColor("--color-horizon", "#c3ccd1"));
  s.scene.background = s.sky ?? horizon;
  s.scene.fog = new THREE.Fog(horizon, 120, 1400);
  s.renderer.toneMappingExposure = 0.9;
  s.sun.position.set(12, 40, 18);
  s.seaMat.color.set(cssColor("--color-sea", "#1d4250"));
  s.dirty = true;
}

type Props = { choice: YachtChoice; view: StudioView; onView: (v: StudioView) => void; className?: string };

export default function YachtStudio({ choice, view, onView, className = "" }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const stage = useRef<Stage | null>(null);
  const choiceRef = useRef(choice);
  const viewRef = useRef(view);
  const [failed, setFailed] = useState(false);
  const [zoomHint, setZoomHint] = useState(false); // 그냥 휠을 굴리면 확대 방법을 잠깐 안내
  const [progress, setProgress] = useState<number | null>(0); // 불러오는 중이면 0~1
  const [shown, setShown] = useState(0); // 배를 띄울 때마다 +1 (구성 입히기를 다시 하라는 신호)

  // 무대(하늘 · 바다 · 빛 · 카메라)는 처음 한 번만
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
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5)); // 2배는 그릴 점이 4배라 무거움
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    el.appendChild(renderer.domElement);

    // 이름표: 3D 위치를 따라다니는 HTML 글자(실내 배치 보기에서만)
    const labels = new CSS2DRenderer();
    labels.domElement.style.position = "absolute";
    labels.domElement.style.inset = "0";
    labels.domElement.style.pointerEvents = "none";
    el.appendChild(labels.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.3, 5000);

    // 바다: 거울 반사 없이 잔물결 무늬만(눈부심 · 렉 방지, 쇼룸과 같은 방식)
    const size = 256;
    const fallback = new THREE.DataTexture(waterNormalPixels(size), size, size, THREE.RGBAFormat);
    fallback.needsUpdate = true;
    const seaMat = new THREE.MeshPhysicalMaterial({ roughness: 0.18, metalness: 0, normalMap: fallback, normalScale: new THREE.Vector2(0.35, 0.35), envMapIntensity: 0.75 });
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

    const hemi = new THREE.HemisphereLight(0xeef3f6, 0x30414b, 0.6);
    const sun = new THREE.DirectionalLight(0xffffff, 0.9);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.02;
    sun.shadow.radius = 4;
    const cam = sun.shadow.camera;
    [cam.left, cam.right, cam.top, cam.bottom, cam.near, cam.far] = [-16, 16, 16, -16, 1, 120];
    scene.add(hemi, sun, sun.target);

    const holder = new THREE.Group();
    const zones = new THREE.Group();
    holder.add(zones);
    scene.add(holder);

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
    controls.autoRotateSpeed = 0.45;
    let resume: ReturnType<typeof setTimeout> | undefined;
    controls.addEventListener("start", () => {
      controls.autoRotate = false;
      clearTimeout(resume);
      if (stage.current) stage.current.tween = null; // 손으로 움직이면 자동 이동 중단
    });
    controls.addEventListener("end", () => {
      clearTimeout(resume);
      if (!calm) resume = setTimeout(() => (controls.autoRotate = stage.current?.view === "outside"), 5000);
    });

    const clock = new THREE.Clock();
    const s: Stage = {
      renderer,
      labels,
      scene,
      camera,
      controls,
      holder,
      ship: null,
      zones,
      sun,
      hemi,
      seaMat,
      sky: null,
      clock,
      tween: null,
      calm,
      lengthM: VESSEL.lengthM,
      view: viewRef.current,
      dirty: true,
    };
    stage.current = s;
    controls.autoRotate = s.view === "outside" && !calm;
    setScene(s);

    // 하늘: 흐린 날 실사 사진(Poly Haven CC0). 배경이자 배를 비추는 빛
    new HDRLoader().load("/textures/sky_overcast_2k.hdr", (t) => {
      t.mapping = THREE.EquirectangularReflectionMapping;
      s.sky = t;
      scene.environment = t;
      scene.backgroundBlurriness = 0.02;
      setScene(s);
    });

    const fit = () => {
      const w = Math.floor(el.clientWidth);
      const h = Math.floor(el.clientHeight);
      if (w === 0 || h === 0) return;
      renderer.setSize(w, h);
      labels.setSize(w, h);
      camera.aspect = w / h;
      // 세로로 긴 휴대폰 화면에서는 배 양 끝이 잘리지 않게 조금 물러서서 봄
      camera.zoom = Math.min(1, camera.aspect / 1.15);
      camera.updateProjectionMatrix();
      s.dirty = true;
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(el);

    renderer.setAnimationLoop(() => {
      const t = clock.getElapsedTime();
      if (!calm) {
        seaMat.normalMap?.offset.set((t * 0.004) % 1, (t * 0.0025) % 1);
        holder.position.y = Math.sin(t * 0.8) * 0.04; // 아주 잔잔한 오르내림
      }
      const tweening = s.tween !== null;
      if (s.tween) {
        const k = Math.min(1, (t - s.tween.start) / s.tween.dur);
        const e = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
        camera.position.lerpVectors(s.tween.fromPos, s.tween.toPos, e);
        controls.target.lerpVectors(s.tween.fromTarget, s.tween.toTarget, e);
        if (k >= 1) s.tween = null;
      }
      const turned = controls.update();
      // 움직임 줄이기를 켰으면, 바뀐 게 없을 때 다시 그리지 않음(컴퓨터가 쉬게)
      if (calm && !turned && !tweening && !s.dirty) return;
      s.dirty = false;
      renderer.render(scene, camera);
      labels.render(scene, camera);
    });

    return () => {
      renderer.setAnimationLoop(null);
      clearTimeout(resume);
      watch.disconnect();
      freeWheel();
      clearTimeout(hintTimer);
      controls.dispose();
      for (const child of [...holder.children]) disposeShip(child);
      sea.geometry.dispose();
      seaMat.dispose();
      fallback.dispose();
      ripples?.dispose();
      s.sky?.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      labels.domElement.remove();
      stage.current = null;
    };
  }, []);

  // 배를 한 번 불러와 띄웁니다(구성안의 배는 한 척).
  useEffect(() => {
    const s = stage.current;
    if (!s) return;
    let cancelled = false; // 불러오는 사이 화면을 떠나면 늦게 온 모형은 버림
    queueMicrotask(() => !cancelled && setProgress(0));
    makeShip({ slug: VESSEL.slug, assumed_length_m: VESSEL.lengthM, assumed_beam_m: null }, (r) => !cancelled && setProgress(r)).then((ship) => {
      if (cancelled || stage.current !== s) {
        disposeShip(ship);
        return;
      }
      if (s.ship) {
        s.holder.remove(s.ship);
        disposeShip(s.ship);
      }
      ship.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.castShadow = true;
          o.receiveShadow = true;
        }
      });
      s.holder.add(ship);
      s.ship = ship;
      const f = framing(VESSEL.lengthM);
      const p = viewPose(s.view, VESSEL.lengthM);
      s.tween = null;
      s.camera.position.copy(p.pos);
      s.controls.target.copy(p.target);
      s.controls.minDistance = f.minDistance;
      s.controls.maxDistance = f.maxDistance;
      s.controls.update();
      setProgress(null);
      setShown((n) => n + 1);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // 고른 구성 입히기 (choice 객체 전체가 아니라 실제 고른 값이 바뀔 때만)
  const { upper, seating, boarding, charge } = choice;
  useEffect(() => {
    choiceRef.current = choice;
    const s = stage.current;
    if (!s) return;
    if (s.ship) dress(s.ship, choice, s.view);
    s.dirty = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [upper, boarding, charge, shown]);

  // 실내 배치 구역은 실내 좌석이 바뀔 때만 다시 만듦
  useEffect(() => {
    const s = stage.current;
    if (s) buildZones(s, { seating });
  }, [seating, shown]);

  // 외관 ↔ 실내 배치
  useEffect(() => {
    viewRef.current = view;
    const s = stage.current;
    if (s && s.view !== view) applyView(s, view, choiceRef.current, true);
  }, [view, shown]);

  if (failed) {
    return (
      <div className={`flex items-center justify-center bg-night p-6 text-center text-sm text-mist ${className}`}>
        이 기기에서는 3D 화면을 그릴 수 없어요. 오른쪽에서 고른 내용은 그대로 남아 있어요.
      </div>
    );
  }
  return (
    <div className={`relative ${className}`}>
      <div ref={box} className="absolute inset-0" aria-label={`${VESSEL.name} 3D 모형`} />
      <div role="group" aria-label="보기 바꾸기" className="absolute left-3 top-3 flex rounded-pill border border-white/25 bg-night/70 p-0.5 backdrop-blur">
          {(
            [
              ["outside", "외관"],
              ["layout", "실내 배치"],
            ] as const
          ).map(([v, label]) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              onClick={() => onView(v)}
              className={`rounded-pill px-3.5 py-1.5 text-xs font-semibold transition-colors ${view === v ? "bg-primary text-night" : "text-mist/85 hover:text-primary"}`}
            >
              {label}
            </button>
          ))}
      </div>
      {zoomHint && (
        <p role="status" className="pointer-events-none absolute inset-x-0 bottom-24 mx-auto w-fit rounded-pill bg-night/80 px-4 py-2 text-xs font-semibold text-mist backdrop-blur-md">
          {ZOOM_HINT}
        </p>
      )}
      {progress !== null && (
        <div role="status" className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="w-52 rounded-card border border-white/15 bg-night/70 px-4 py-3 text-mist backdrop-blur-md">
            <p className="flex justify-between text-xs font-semibold">
              <span>배를 띄우는 중</span>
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
