import { describe, expect, it } from "vitest";
import { pickFallbackTone } from "./format";
import { SAMPLE_SPOTS } from "./sample-spots";

describe("pickFallbackTone", () => {
  it("바다가 있으면 바다 색을 먼저 고른다", () => {
    expect(pickFallbackTone(["오름", "바다"])).toBe("sea");
  });

  it("오름이나 숲은 초록 계열", () => {
    expect(pickFallbackTone(["오름"])).toBe("green");
    expect(pickFallbackTone(["숲길"])).toBe("green");
  });

  it("그 밖이나 태그가 없으면 모래 계열", () => {
    expect(pickFallbackTone(["실내"])).toBe("sand");
    expect(pickFallbackTone([])).toBe("sand");
  });
});

// 공개 라이선스 사진은 출처를 꼭 보여 줘야 하므로, 사진이 있는 곳은 출처도 있어야 합니다.
describe("SAMPLE_SPOTS", () => {
  it("사진이 있는 곳은 저작자·라이선스와 원본 주소가 있다", () => {
    for (const spot of SAMPLE_SPOTS) {
      if (spot.image_url) {
        expect(spot.image_credit, spot.title).toBeTruthy();
        expect(spot.image_source_url, spot.title).toMatch(/^https:\/\//);
      }
    }
  });

  it("id 가 겹치지 않는다", () => {
    const ids = SAMPLE_SPOTS.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
