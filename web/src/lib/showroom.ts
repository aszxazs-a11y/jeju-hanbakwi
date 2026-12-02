// 3D 바다 쇼룸의 설정과 계산. 화면(WebGL) 없이 테스트할 수 있게 순수 함수로 둡니다.

/** 카메라가 처음 서는 방향(도). 배의 오른쪽 앞에서 비스듬히 내려다봅니다. */
export const VIEW_ANGLE = { azimuth: 32, elevation: 17 }; // 낮게: 배 옆모습 · 디테일이 잘 보이도록

/** 넓은 화면은 오른쪽에 설명 패널이 겹치므로, 배를 이만큼(px) 왼쪽으로 비켜 그립니다. */
export function sideShift(width: number) {
  return width >= 768 ? Math.min(190, width * 0.17) : 0;
}

/**
 * 보기 방식: 실물 → 면 → 선 → 점. 트윈쉽스가 실제 배를 스캔해 디지털 데이터(점 구름 · 선 · 면)로 바꾸는 흐름을 거꾸로 보여 줍니다.
 * real = 색 · 재질 그대로 / surface = 회색 면(형상만) / line = 모서리 선 / point = 점 구름
 */
export const LOOKS = [
  { id: "real", label: "REAL", hint: "실물" },
  { id: "surface", label: "SURFACE", hint: "면" },
  { id: "line", label: "LINE", hint: "선" },
  { id: "point", label: "POINT", hint: "점" },
] as const;
export type Look = (typeof LOOKS)[number]["id"];

/** 점 구름에 쓸 점 개수 줄이기: 꼭짓점이 많으면 일정 간격으로 건너뛰어 대략 max 개만 남깁니다(무거워지지 않게). */
export function pointStride(vertexCount: number, max = 60000) {
  return Math.max(1, Math.ceil(vertexCount / max));
}

/**
 * 화면 품질. full = 그림자 · 1.5배 해상도 · 자동 회전 · 흔들림 / lite = 그림자 끄고 해상도 낮추고, 움직일 때만 다시 그림.
 * 그래픽 가속이 꺼진 브라우저(CPU 로 3D 를 그림)나 실제로 느린 기기에서 렉을 줄이려고 둡니다.
 */
export type Quality = "full" | "lite";

/** WebGL 이 알려 주는 그리는 장치 이름이 '그래픽카드 없이 CPU 로 그리는' 방식인지 */
export function isSoftwareRenderer(name: string) {
  return /swiftshader|basic render|llvmpipe|software|softpipe/i.test(name);
}

/** 처음 품질 고르기(장치 이름) → 띄운 뒤 잰 초당 장수가 낮으면 가볍게. 한 번 가볍게 바뀌면 되돌리지 않습니다(왔다 갔다 하면 더 거슬림). */
export function pickQuality(rendererName: string, fps?: number): Quality {
  if (isSoftwareRenderer(rendererName)) return "lite";
  if (fps !== undefined && fps < 28) return "lite";
  return "full";
}

/** 품질별 설정. movingPixelRatio = 돌리는 동안의 해상도(가벼운 모드는 움직이는 동안만 거칠게, 멈추면 선명하게 다시 그림) */
export function qualitySettings(q: Quality) {
  return q === "full"
    ? { pixelRatio: 1.5, shadows: true, motion: true, movingPixelRatio: 1.5 }
    : { pixelRatio: 0.85, shadows: false, motion: false, movingPixelRatio: 0.45 };
}

/** 도 → 라디안 */
export const rad = (deg: number) => (deg * Math.PI) / 180;

/**
 * 배 길이에 맞춘 카메라 자리. 작은 배는 가까이, 큰 배는 멀리서 봐야 배 전체가 화면에 들어옵니다.
 * 돌려주는 값: 카메라 위치 [x, y, z], 바라볼 점, 돌려 볼 때 가까이 · 멀리 한계
 */
export function framing(lengthM: number) {
  const L = Math.max(4, lengthM);
  const distance = L * 1.4 + 5; // 배가 주인공: 가까이서 크게
  const az = rad(VIEW_ANGLE.azimuth);
  const el = rad(VIEW_ANGLE.elevation);
  const target: [number, number, number] = [0, L * 0.08, 0];
  const position: [number, number, number] = [
    distance * Math.cos(el) * Math.cos(az),
    target[1] + distance * Math.sin(el),
    distance * Math.cos(el) * Math.sin(az),
  ];
  return { position, target, minDistance: L * 0.8 + 3, maxDistance: L * 4 + 20 };
}

/**
 * 내부 구조를 볼 때 카메라 자리: 잘라 낸 쪽(좌현, -z)에서 거의 옆으로, 조금 더 가까이 · 낮게.
 * lift = 배를 물 위로 들어 올린 높이(바라보는 점도 같이 올림)
 */
export function insideView(lengthM: number, lift: number) {
  const L = Math.max(4, lengthM);
  const distance = L * 1.6 + 7;
  const az = rad(-76);
  const el = rad(16);
  const target: [number, number, number] = [0, lift + L * 0.06 + 0.4, 0];
  const position: [number, number, number] = [
    distance * Math.cos(el) * Math.cos(az),
    target[1] + distance * Math.sin(el),
    distance * Math.cos(el) * Math.sin(az),
  ];
  return { position, target };
}

/** 배가 물결 따라 흔들리는 정도(시간 t 초). 위아래 · 앞뒤 · 좌우 기울기 */
export function bob(t: number, lengthM: number) {
  const s = Math.min(1, 10 / Math.max(4, lengthM)); // 큰 배일수록 덜 흔들림
  return {
    y: Math.sin(t * 1.1) * 0.12 * s,
    pitch: Math.sin(t * 0.7 + 1) * 0.012 * s,
    roll: Math.sin(t * 0.9) * 0.025 * s,
  };
}

/** 배를 바꿀 때 물속에서 떠오르는 높이(0 → 1 진행에 따라 -2m → 0m, 끝에서 부드럽게 멈춤) */
export function riseOffset(progress: number) {
  const p = Math.min(1, Math.max(0, progress));
  return -2 * (1 - p) ** 3;
}

/** 시드 고정 난수(같은 시드면 늘 같은 물결 무늬) */
function random(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * 물결 무늬(노멀 맵) 픽셀을 직접 만듭니다. 이미지 파일을 내려받지 않아도 되고 저작권 걱정도 없어요.
 * 여러 방향의 잔물결(사인파)을 겹친 높이에서 기울기를 구해 RGB 로 적습니다.
 * 파마다 주기가 그림 한 장에 딱 맞게 정수 번 반복되므로, 바다에 이어 붙여도 이음매가 보이지 않습니다.
 */
export function waterNormalPixels(size = 256, seed = 7, waves = 48, maxFreq = 28): Uint8Array {
  const rnd = random(seed);
  const list: { fx: number; fy: number; amp: number; phase: number }[] = [];
  // 큰 물결부터 아주 잔 물결까지 고루 섞어야 바다처럼 보입니다(잔물결이 없으면 천처럼 매끈해 보임).
  const limit = Math.min(maxFreq, size / 4);
  while (list.length < waves) {
    const f0 = 2 + (limit - 2) * rnd() ** 1.5;
    const angle = rnd() * Math.PI * 2;
    const fx = Math.round(Math.cos(angle) * f0);
    const fy = Math.round(Math.sin(angle) * f0);
    const f = Math.hypot(fx, fy);
    if (f < 1) continue;
    list.push({ fx, fy, amp: 1 / f, phase: rnd() * Math.PI * 2 });
  }
  const data = new Uint8Array(size * size * 4);
  const k = (2 * Math.PI) / size;
  // 기울기 세기: 평균 기울기가 0.35 쯤 되게 맞춥니다(그림 크기 · 파 개수와 상관없이 같은 느낌)
  const rms = Math.sqrt(list.reduce((sum, w) => sum + (w.amp ** 2 * (w.fx ** 2 + w.fy ** 2)) / 2, 0));
  const strength = 0.35 / rms;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let dx = 0;
      let dy = 0;
      for (const w of list) {
        const c = Math.cos(k * (w.fx * x + w.fy * y) + w.phase) * w.amp;
        dx += c * w.fx;
        dy += c * w.fy;
      }
      const nx = -dx * strength;
      const ny = -dy * strength;
      const len = Math.hypot(nx, ny, 1);
      const i = (y * size + x) * 4;
      data[i] = Math.round(((nx / len) * 0.5 + 0.5) * 255);
      data[i + 1] = Math.round(((ny / len) * 0.5 + 0.5) * 255);
      data[i + 2] = Math.round(((1 / len) * 0.5 + 0.5) * 255);
      data[i + 3] = 255;
    }
  }
  return data;
}
