// 챗봇 동그라미 · 대화창을 끌어서 옮길 때 쓰는 위치 계산(화면 없이 테스트하는 순수 함수).
// 위치는 화면 왼쪽 위 기준 (x, y) 픽셀입니다. 저장 · 끌기 처리는 hooks/useChatPosition.ts 가 합니다.

export type Point = { x: number; y: number };
export type Size = { width: number; height: number };
export type Rect = Point & Size;

/** 이만큼(px) 움직여야 "끌기"로 봅니다. 손가락이 살짝 떨려도 그냥 누르기로 남게 */
export const DRAG_THRESHOLD = 6;
/** 화면 가장자리와 띄울 틈(px) — 동그라미가 화면 밖으로 나가 못 찾는 일이 없게 */
export const EDGE = 8;
/** 동그라미와 대화창 사이 틈(px) */
export const PANEL_GAP = 12;
/** 이 너비부터 넓은 화면(태블릿 · PC). 좁은 폰에서는 대화창이 거의 꽉 차서 옮기지 않습니다 */
export const WIDE_MIN = 768;
/** 저장소 이름 */
export const CHAT_POSITION_KEY = "jeju-chat-position";

const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), Math.max(min, max));

/** 물건(size)이 화면(view) 안에 다 보이도록 위치를 끌어당깁니다. 화면보다 크면 왼쪽 · 위에 붙입니다 */
export function clampPoint(p: Point, size: Size, view: Size, edge = EDGE): Point {
  return {
    x: Math.round(clamp(p.x, edge, view.width - size.width - edge)),
    y: Math.round(clamp(p.y, edge, view.height - size.height - edge)),
  };
}

/** 누른 곳에서 충분히 멀어졌으면 true(끌기 시작) */
export function movedEnough(from: Point, to: Point, threshold = DRAG_THRESHOLD): boolean {
  return Math.hypot(to.x - from.x, to.y - from.y) >= threshold;
}

/**
 * 동그라미 옆 어디에 대화창을 열지 정합니다.
 * 동그라미가 화면 아래쪽이면 위로, 위쪽이면 아래로 열고,
 * 오른쪽에 있으면 오른쪽 끝을, 왼쪽에 있으면 왼쪽 끝을 맞춥니다. 마지막에 화면 안으로 끌어당깁니다.
 */
export function panelPlacement(button: Rect, panel: Size, view: Size, gap = PANEL_GAP): Point {
  const below = button.y + button.height / 2 < view.height / 2;
  const onLeft = button.x + button.width / 2 < view.width / 2;
  const p = {
    x: onLeft ? button.x : button.x + button.width - panel.width,
    y: below ? button.y + button.height + gap : button.y - gap - panel.height,
  };
  return clampPoint(p, panel, view);
}

/** 넓은 화면에서 대화창 크기(CSS 의 md:w-[380px] · md:h-[min(560px,100vh-8rem)] 와 같은 값) */
export function panelSize(view: Size): Size {
  return { width: Math.min(380, view.width - EDGE * 2), height: Math.min(560, view.height - 128) };
}

/** 저장해 둔 글을 위치로. 모양이 틀리면 null(처음 자리) */
export function parsePoint(raw: string | null): Point | null {
  if (!raw) return null;
  try {
    const v: unknown = JSON.parse(raw);
    if (typeof v !== "object" || v === null) return null;
    const { x, y } = v as Record<string, unknown>;
    if (typeof x !== "number" || typeof y !== "number" || !Number.isFinite(x) || !Number.isFinite(y)) return null;
    return { x, y };
  } catch {
    return null;
  }
}

/** "1280x720" → 크기. 서버에서 그릴 때(빈 글)는 null */
export function parseView(raw: string): Size | null {
  const m = /^(\d+)x(\d+)$/.exec(raw);
  return m ? { width: Number(m[1]), height: Number(m[2]) } : null;
}
