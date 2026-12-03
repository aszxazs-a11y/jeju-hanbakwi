import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { VESSELS } from "./scenes";
import { buildShip, disposeShip, hasShipModel } from "./shipModels";
import { bob, findVessel, framing, heroDrop, insideView, isSoftwareRenderer, pickQuality, qualitySettings, riseOffset, waterNormalPixels } from "./showroom";

describe("화면 품질(가벼운 모드)", () => {
  it("그래픽카드 없이 CPU 로 그리는 브라우저를 알아본다", () => {
    expect(isSoftwareRenderer("ANGLE (Microsoft, Microsoft Basic Render Driver (0x0000008C) Direct3D11)")).toBe(true);
    expect(isSoftwareRenderer("ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)))")).toBe(true);
    expect(isSoftwareRenderer("ANGLE (AMD, AMD Radeon (TM) Graphics (0x000015E7) Direct3D11)")).toBe(false);
  });
  it("CPU 로 그리거나 초당 28장보다 느리면 가벼운 모드", () => {
    expect(pickQuality("Microsoft Basic Render Driver")).toBe("lite");
    expect(pickQuality("AMD Radeon", 8)).toBe("lite");
    expect(pickQuality("AMD Radeon", 55)).toBe("full");
    expect(pickQuality("AMD Radeon")).toBe("full");
  });
  it("가벼운 모드는 그림자를 끄고 해상도를 낮춘다", () => {
    expect(qualitySettings("lite").shadows).toBe(false);
    expect(qualitySettings("lite").pixelRatio).toBeLessThan(qualitySettings("full").pixelRatio);
    expect(qualitySettings("lite").movingPixelRatio).toBeLessThan(qualitySettings("lite").pixelRatio);
  });
});

describe("카메라 자리", () => {
  it("넓은 화면은 배를 제목 아래로 내리고, 휴대폰 폭은 그대로", () => {
    expect(heroDrop(1280, 800)).toBeGreaterThan(50);
    expect(heroDrop(375, 812)).toBe(0);
  });
  it("큰 배일수록 멀리서 본다", () => {
    const small = framing(8);
    const big = framing(20);
    const dist = (f: ReturnType<typeof framing>) => Math.hypot(...f.position);
    expect(dist(big)).toBeGreaterThan(dist(small));
    expect(big.maxDistance).toBeGreaterThan(big.minDistance);
  });
  it("내부 보기는 잘라 낸 쪽(-z)에서 거의 옆으로, 배 전체가 들어오는 거리에서 본다", () => {
    const inside = insideView(12, 0.9);
    expect(inside.position[2]).toBeLessThan(-Math.abs(inside.position[0]));
    const d = Math.hypot(...inside.position);
    expect(d).toBeGreaterThan(12);
    expect(d).toBeLessThan(36);
    expect(inside.target[1]).toBeGreaterThan(0.9);
  });
  it("카메라는 늘 물 위에 있다", () => {
    for (const L of [0, 4, 12, 30]) expect(framing(L).position[1]).toBeGreaterThan(1);
  });
});

describe("흔들림 · 떠오르기", () => {
  it("흔들림은 작고, 큰 배는 덜 흔들린다", () => {
    for (let t = 0; t < 10; t += 0.37) {
      expect(Math.abs(bob(t, 12).y)).toBeLessThanOrEqual(0.12);
      expect(Math.abs(bob(t, 20).roll)).toBeLessThanOrEqual(Math.abs(0.025 * 0.5) + 1e-9);
    }
  });
  it("물속 -2m 에서 시작해 0m 에서 멈춘다", () => {
    expect(riseOffset(0)).toBe(-2);
    expect(riseOffset(1)).toBeCloseTo(0);
    expect(riseOffset(5)).toBeCloseTo(0);
    expect(riseOffset(0.5)).toBeGreaterThan(-2);
  });
});

describe("물결 무늬", () => {
  it("크기에 맞는 RGBA 픽셀이고, 대체로 위(파란 값)를 향한다", () => {
    const px = waterNormalPixels(32, 1, 8);
    expect(px).toHaveLength(32 * 32 * 4);
    let blue = 0;
    for (let i = 0; i < px.length; i += 4) blue += px[i + 2];
    expect(blue / (32 * 32)).toBeGreaterThan(200);
  });
  it("같은 시드면 같은 무늬", () => {
    expect(waterNormalPixels(16, 3, 4)).toEqual(waterNormalPixels(16, 3, 4));
  });
});

describe("배 모형", () => {
  it("배 5종 모두 전용 모형이 있다", () => {
    for (const v of VESSELS) expect(hasShipModel(v.slug)).toBe(true);
  });
  it("모형 길이가 데이터의 가정 길이와 비슷하다 (±25%)", () => {
    for (const v of VESSELS) {
      const ship = buildShip(v.slug, v.assumed_length_m, v.assumed_beam_m);
      const size = new THREE.Box3().setFromObject(ship).getSize(new THREE.Vector3());
      const L = v.assumed_length_m ?? 0;
      expect(size.x).toBeGreaterThan(L * 0.75);
      expect(size.x).toBeLessThan(L * 1.25);
      expect(size.y).toBeGreaterThan(1); // 물 위로 솟은 부분이 있다
      disposeShip(ship);
    }
  });
  it("배마다 이름표 4개 이상, 안쪽 부품이 있다", () => {
    for (const v of VESSELS) {
      const ship = buildShip(v.slug, v.assumed_length_m, v.assumed_beam_m);
      const labels = ship.userData.labels as THREE.Object3D[];
      expect(labels.length).toBeGreaterThanOrEqual(4);
      let interior = 0;
      let shells = 0;
      ship.traverse((o) => {
        if (o instanceof THREE.Mesh && o.userData.interior) interior++;
        if (o instanceof THREE.Mesh && o.userData.shell) shells++;
      });
      expect(interior).toBeGreaterThan(0);
      expect(shells).toBeGreaterThan(0);
      disposeShip(ship);
    }
  });
  it("모르는 배는 기본 모형을 가정 길이로 만든다", () => {
    expect(hasShipModel("nope")).toBe(false);
    const ship = buildShip("nope", 9, 3);
    const size = new THREE.Box3().setFromObject(ship).getSize(new THREE.Vector3());
    expect(size.x).toBeGreaterThan(8);
    expect(size.x).toBeLessThan(10);
  });
});

describe("앱 웹뷰 주소로 배 찾기", () => {
  it("이름표가 맞으면 그 배, 없거나 틀리면 첫 번째 배", () => {
    expect(findVessel(VESSELS, "wind_ctv")?.slug).toBe("wind_ctv");
    expect(findVessel(VESSELS, " Wind_CTV ")?.slug).toBe("wind_ctv");
    expect(findVessel(VESSELS, null)?.slug).toBe(VESSELS[0].slug);
    expect(findVessel(VESSELS, "nope")?.slug).toBe(VESSELS[0].slug);
    expect(findVessel([], "wind_ctv")).toBeUndefined();
  });
});
