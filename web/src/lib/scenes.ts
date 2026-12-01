// 임시 데이터입니다. 서버(API) 호출로 바꾸기 전까지 sample-*.json 을 화면 안에서 직접 찾고 거릅니다.
// (같은 데이터가 로컬 DB 에도 들어 있습니다: supabase/seed_vessels_scenes.sql)
import sampleScenes from "./sample-scenes.json";
import sampleVessels from "./sample-vessels.json";
import type { Scene, Vessel } from "./types";

export const VESSELS: Vessel[] = sampleVessels;
export const SCENES: Scene[] = sampleScenes;

/** 배 번호로 배 하나. 없으면 undefined. */
export function getVessel(id: number): Vessel | undefined {
  return VESSELS.find((v) => v.id === id);
}

/** 배 이름표(slug)로 배 하나. 없으면 undefined. */
export function getVesselBySlug(slug: string): Vessel | undefined {
  return VESSELS.find((v) => v.slug === slug);
}

type SceneFilter = { q?: string; vessel?: string };

/** 임시 데이터에서 장면 찾기. (규칙은 filterScenes 와 같습니다) */
export function findScenes(filter: SceneFilter = {}): Scene[] {
  return filterScenes(SCENES, VESSELS, filter);
}

/**
 * 장면 거르기 (서버에서 받은 목록에도 그대로 씁니다).
 * vessel(배 이름표)이 있으면 그 배의 장면만, q(검색어)가 있으면 제목 · 포구 · 주소 · 한 줄에서 찾습니다.
 * 비어 있는 조건은 무시합니다. 없는 배 이름표면 빈 목록입니다.
 */
export function filterScenes(scenes: Scene[], vessels: Vessel[], { q = "", vessel = "" }: SceneFilter = {}): Scene[] {
  const word = q.trim().toLowerCase();
  const target = vessel ? vessels.find((v) => v.slug === vessel) : undefined;
  if (vessel && !target) return [];
  return scenes.filter((scene) => {
    if (target && scene.vessel_id !== target.id) return false;
    if (word && !`${scene.title} ${scene.port_name} ${scene.address} ${scene.one_liner}`.toLowerCase().includes(word)) {
      return false;
    }
    return true;
  });
}

/** 주소의 id(글자)로 장면 하나. 없거나 숫자가 아니면 undefined. */
export function getScene(id: string): Scene | undefined {
  return SCENES.find((scene) => String(scene.id) === id);
}

/** 배마다 장면이 몇 곳인지. (홈 카드의 "장면 n곳") */
export function countScenesByVessel(scenes: Scene[] = SCENES): Record<number, number> {
  const counts: Record<number, number> = {};
  for (const scene of scenes) counts[scene.vessel_id] = (counts[scene.vessel_id] ?? 0) + 1;
  return counts;
}

/** 가정 치수 글자. 둘 다 없으면 빈 글자. 예: "길이 12m · 폭 4m (가정)" */
export function formatAssumedSize(v: Pick<Vessel, "assumed_length_m" | "assumed_beam_m">): string {
  const parts: string[] = [];
  if (v.assumed_length_m != null) parts.push(`길이 ${v.assumed_length_m}m`);
  if (v.assumed_beam_m != null) parts.push(`폭 ${v.assumed_beam_m}m`);
  return parts.length ? `${parts.join(" · ")} (가정)` : "";
}

/** 위도 · 경도를 소수 4자리 글자로. 예: "33.5325, 126.8850" */
export function formatLatLng(lat: number, lng: number): string {
  return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
}
