// 배 모형 불러오기: 블렌더로 만든 고품질 모형(glb)이 있으면 그것을, 없으면 코드 모형(shipModels)을 씁니다.
// glb 는 tools/build_ships_blender.py 가 만듭니다. 블렌더에서 붙인 표시(shell · interior · label · hull)는 userData 로 들어옵니다.
import * as THREE from "three";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { hullLines, type HullParams } from "./hullForm";
import { addLabelAnchors, buildShip, HULLS } from "./shipModels";
import type { Vessel } from "./types";

/** 블렌더 모형이 준비된 배 (없는 배는 주소를 부르지 않아 404 를 내지 않습니다). tour_catamaran 은 전기 레저관광선 구성안(/yacht) 전용 */
export const BLENDER_MODELS = new Set(["haenyeo_support", "floating_shelter", "debris_drone", "wind_ctv", "electric_yacht", "tour_catamaran"]);

export const shipModelUrl = (slug: string) => `/models/ships/${slug}.glb`;

/**
 * glb 모형을 웹 쇼룸 · 도면에 맞게 손봅니다.
 * - 여러 재질을 쓰는 물체는 glTF 에서 묶음(Group) 아래 여러 조각으로 나뉘므로, 위의 표시(shell · interior)를 조각에 물려줍니다.
 * - 겉껍데기는 내부 보기에서 잘라 내므로 재질을 따로 복사하고 양면을 그립니다(같은 재질을 쓰는 다른 부품까지 잘리지 않게).
 * - 선체에는 도면용 선도(단면선 · 수선)를 붙입니다.
 */
export function prepareModel(model: THREE.Object3D) {
  model.traverse((o) => {
    const parent = o.parent;
    if (parent && o !== model) {
      if (parent.userData.shell) o.userData.shell = 1;
      if (parent.userData.interior) o.userData.interior = 1;
      if (parent.userData.noDrawing) o.userData.noDrawing = 1; // 계류줄 · 부표처럼 도면에서 빼는 부품
    }
    // 선체 옆면의 등록번호 글자(블렌더 이름 '번호…' · '이름_…'): 내부 보기에서 선체를 잘라 내면 글자만 허공에 남으므로 표시해 둡니다
    if (/^(번호|이름_)/.test(o.name)) o.userData.hullText = 1;
    const key = o.userData.hull as string | undefined;
    if (key && key in HULLS) o.userData.hullLines = hullLines(HULLS[key as keyof typeof HULLS] as HullParams);
    if (o instanceof THREE.Mesh) {
      o.castShadow = true;
      o.receiveShadow = true;
      if (o.userData.shell) {
        const m = (o.material as THREE.Material).clone();
        m.side = THREE.DoubleSide;
        o.material = m;
      }
    }
  });
}

// 모형의 모양 데이터는 Draco 로 압축되어 있습니다(파일 크기를 몇 분의 1로).
// 해독기(public/draco)는 three.js 에 들어 있는 파일을 복사한 것이고, 처음 배를 불러올 때 한 번만 받습니다.
const draco = new DRACOLoader();
draco.setDecoderPath("/draco/");
draco.setDecoderConfig({ type: "wasm" });
// 해독기를 배 파일과 동시에 받기 시작(배 파일이 다 온 뒤에야 받으면 그만큼 늦게 뜸)
if (typeof window !== "undefined") draco.preload();
const loader = new GLTFLoader();
loader.setDRACOLoader(draco);

/**
 * 배 탭에 마우스를 올리면 그 배 파일을 미리 받아 둡니다(브라우저가 보관 → 눌렀을 때 바로 열림).
 * 처음부터 다섯 척을 다 받지 않는 까닭: 휴대폰 데이터를 아끼려고(한 척 2MB 안팎).
 */
const prefetched = new Set<string>();
export function prefetchShip(slug: string) {
  if (!BLENDER_MODELS.has(slug) || prefetched.has(slug)) return;
  prefetched.add(slug);
  fetch(shipModelUrl(slug)).catch(() => prefetched.delete(slug));
}

/** 쇼룸 · 도면에 띄울 배. 블렌더 모형을 못 불러오면 코드 모형으로 대신합니다. */
export async function makeShip(
  vessel: Pick<Vessel, "slug" | "assumed_length_m" | "assumed_beam_m">,
  onProgress?: (ratio: number) => void, // 0~1, 내려받은 정도(로딩 표시용)
): Promise<THREE.Group> {
  const design = HULLS[vessel.slug as keyof typeof HULLS]?.length;
  if (BLENDER_MODELS.has(vessel.slug) && design) {
    try {
      const gltf = await loader.loadAsync(shipModelUrl(vessel.slug), (e) => {
        if (onProgress && e.total) onProgress(e.loaded / e.total);
      });
      const model = gltf.scene;
      prepareModel(model);
      const labels = addLabelAnchors(model);
      if (vessel.assumed_length_m) model.scale.setScalar(vessel.assumed_length_m / design);
      const group = new THREE.Group();
      group.add(model);
      group.name = vessel.slug;
      group.userData.labels = labels;
      group.userData.source = "blender";
      return group;
    } catch {
      // 파일이 없거나 깨졌으면 아래 코드 모형으로
    }
  }
  return buildShip(vessel.slug, vessel.assumed_length_m, vessel.assumed_beam_m);
}
