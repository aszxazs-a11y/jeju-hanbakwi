import { describe, expect, it } from "vitest";
import {
  countScenesByVessel,
  filterScenes,
  findScenes,
  formatAssumedSize,
  formatLatLng,
  getScene,
  getVessel,
  getVesselBySlug,
  SCENES,
  VESSELS,
} from "./scenes";

describe("샘플 데이터", () => {
  it("배 4종 · 장면 20곳, id 가 겹치지 않는다", () => {
    expect(VESSELS).toHaveLength(4);
    expect(SCENES).toHaveLength(20);
    expect(new Set(SCENES.map((s) => s.id)).size).toBe(20);
  });
  it("모든 장면의 배가 실제로 있고, 위치가 제주 앞바다 범위 안이다", () => {
    for (const s of SCENES) {
      expect(getVessel(s.vessel_id)).toBeDefined();
      expect(s.lat).toBeGreaterThan(33.1);
      expect(s.lat).toBeLessThan(33.6);
      expect(s.lng).toBeGreaterThan(126.1);
      expect(s.lng).toBeLessThan(127.0);
      expect(s.data_source).toContain("어촌정주어항");
    }
  });
});

describe("findScenes", () => {
  it("조건이 없으면 전부", () => {
    expect(findScenes()).toHaveLength(20);
  });
  it("배 이름표로 거른다 (6 · 5 · 6 · 3)", () => {
    expect(findScenes({ vessel: "haenyeo_support" })).toHaveLength(6);
    expect(findScenes({ vessel: "floating_shelter" })).toHaveLength(5);
    expect(findScenes({ vessel: "debris_drone" })).toHaveLength(6);
    expect(findScenes({ vessel: "wind_ctv" })).toHaveLength(3);
  });
  it("검색어는 제목 · 포구 · 주소 · 한 줄에서 찾고, 배와 함께 쓸 수 있다", () => {
    expect(findScenes({ q: "하도" }).map((s) => s.port_name)).toEqual(["하도항"]);
    expect(findScenes({ q: "한림", vessel: "debris_drone" }).map((s) => s.port_name)).toEqual(["협재항", "금능항"]);
  });
  it("없는 배 이름표나 없는 글자면 빈 목록", () => {
    expect(findScenes({ vessel: "nope" })).toEqual([]);
    expect(findScenes({ q: "없는마을" })).toEqual([]);
  });
});

describe("filterScenes (서버에서 받은 목록에도 같은 규칙)", () => {
  it("넘겨준 목록 안에서만 거른다", () => {
    const two = SCENES.slice(0, 2); // 하도, 온평
    expect(filterScenes(two, VESSELS, {}).map((s) => s.port_name)).toEqual(["하도항", "온평항"]);
    expect(filterScenes(two, VESSELS, { q: "온평" }).map((s) => s.port_name)).toEqual(["온평항"]);
    expect(filterScenes(two, VESSELS, { vessel: "wind_ctv" })).toEqual([]);
  });
  it("배 목록이 비어 있으면 배 이름표 거르기는 빈 목록", () => {
    expect(filterScenes(SCENES, [], { vessel: "haenyeo_support" })).toEqual([]);
  });
  it("장면 수 세기는 넘겨준 목록 기준", () => {
    expect(countScenesByVessel(SCENES.slice(0, 2))).toEqual({ 1: 2 });
  });
});

describe("하나 찾기", () => {
  it("장면 · 배를 id · 이름표로 찾는다", () => {
    expect(getScene("1")?.port_name).toBe("하도항");
    expect(getScene("abc")).toBeUndefined();
    expect(getVesselBySlug("wind_ctv")?.name).toBe("해상풍력 인력이송선");
    expect(getVessel(99)).toBeUndefined();
  });
  it("배마다 장면 수를 센다", () => {
    expect(countScenesByVessel()).toEqual({ 1: 6, 2: 5, 3: 6, 4: 3 });
  });
});

describe("글자 만들기", () => {
  it("가정 치수", () => {
    expect(formatAssumedSize({ assumed_length_m: 12, assumed_beam_m: 4 })).toBe("길이 12m · 폭 4m (가정)");
    expect(formatAssumedSize({ assumed_length_m: 12, assumed_beam_m: null })).toBe("길이 12m (가정)");
    expect(formatAssumedSize({ assumed_length_m: null, assumed_beam_m: null })).toBe("");
  });
  it("위도 · 경도", () => {
    expect(formatLatLng(33.53252, 126.88495)).toBe("33.5325, 126.8850");
  });
});
