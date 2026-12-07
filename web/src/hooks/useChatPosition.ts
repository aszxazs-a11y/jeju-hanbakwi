"use client";

// 이 파일이 하는 일: 챗봇 동그라미를 끌어서 옮긴 자리를 이 브라우저(localStorage)에 기억하고,
// 마우스 · 손가락으로 끄는 동작을 위치로 바꿔 줍니다. 계산은 lib/chatPosition.ts 의 순수 함수를 씁니다.
import { useCallback, useRef, useSyncExternalStore } from "react";
import type { PointerEvent as ReactPointerEvent, RefObject } from "react";
import { CHAT_POSITION_KEY, clampPoint, movedEnough, parsePoint, parseView } from "@/lib/chatPosition";
import type { Point, Size } from "@/lib/chatPosition";

// ── 동그라미 자리(새로고침해도 남게) ─────────────────────────
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());
let loaded = false;
let saved: Point | null = null; // null = 처음 자리(오른쪽 아래)

function subscribeSaved(on: () => void) {
  listeners.add(on);
  return () => {
    listeners.delete(on);
  };
}

function readSaved(): Point | null {
  if (!loaded) {
    loaded = true;
    try {
      saved = parsePoint(window.localStorage.getItem(CHAT_POSITION_KEY));
    } catch {
      saved = null; // 저장소를 못 쓰는 브라우저: 처음 자리에서 시작
    }
  }
  return saved;
}

/** 자리를 바꿉니다. persist 가 true 일 때만 저장소에 씁니다(끄는 중에는 매번 쓰지 않게) */
function writeSaved(next: Point | null, persist: boolean) {
  saved = next;
  if (persist) {
    try {
      if (next) window.localStorage.setItem(CHAT_POSITION_KEY, JSON.stringify(next));
      else window.localStorage.removeItem(CHAT_POSITION_KEY);
    } catch {
      // 저장 못 해도 이 탭에서는 옮긴 자리 그대로
    }
  }
  notify();
}

// ── 화면 크기(창 크기를 바꾸면 화면 안으로 다시 끌어당기려고) ─────
function subscribeView(on: () => void) {
  window.addEventListener("resize", on);
  return () => window.removeEventListener("resize", on);
}
// 같은 크기면 같은 글 → 다시 그리지 않음
const readView = () => `${window.innerWidth}x${window.innerHeight}`;

/** 지금 화면 크기. 서버에서 그릴 때는 null */
export function useViewport(): Size | null {
  return parseView(useSyncExternalStore(subscribeView, readView, () => ""));
}

/** 동그라미 크기(h-14 w-14 = 56px) */
export const BUTTON_SIZE: Size = { width: 56, height: 56 };

/** 동그라미 자리. 옮긴 적이 없으면 null(CSS 의 처음 자리) */
export function useChatButtonPosition() {
  const raw = useSyncExternalStore(subscribeSaved, readSaved, () => null);
  const view = useViewport();
  // 창이 작아져도 동그라미가 화면 밖에 남지 않게, 그릴 때마다 화면 안으로
  const position = raw && view ? clampPoint(raw, BUTTON_SIZE, view) : null;
  const move = useCallback((p: Point, done: boolean) => writeSaved(p, done), []);
  const reset = useCallback(() => writeSaved(null, true), []);
  return { position, move, reset };
}

// ── 끌기 ────────────────────────────────────────────────
type Drag = { id: number; start: Point; origin: Point; size: Size; moved: boolean; last: Point };

/**
 * 누르고 끌면 target 요소의 새 왼쪽 위 자리를 onMove 로 알려 줍니다(놓을 때 done = true).
 * 조금만 움직이고 놓으면 끌기가 아니라 누르기로 남습니다. 끈 뒤 따라오는 click 은 wasDragged() 로 거릅니다.
 * 손잡이 안의 다른 단추(닫기 등)를 누를 때는 끌지 않습니다.
 */
export function useDragMove(target: RefObject<HTMLElement | null>, onMove: (p: Point, done: boolean) => void) {
  const drag = useRef<Drag | null>(null);
  const dragged = useRef(false);

  const onPointerDown = (e: ReactPointerEvent<HTMLElement>) => {
    if (e.button !== 0 || !target.current) return;
    const hit = (e.target as Element).closest("button, a, input, textarea");
    if (hit && hit !== e.currentTarget) return;
    const r = target.current.getBoundingClientRect();
    drag.current = {
      id: e.pointerId,
      start: { x: e.clientX, y: e.clientY },
      origin: { x: r.left, y: r.top },
      size: { width: r.width, height: r.height },
      moved: false,
      last: { x: r.left, y: r.top },
    };
    dragged.current = false;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const now = { x: e.clientX, y: e.clientY };
    if (!d.moved && !movedEnough(d.start, now)) return;
    d.moved = true;
    const view = { width: window.innerWidth, height: window.innerHeight };
    d.last = clampPoint({ x: d.origin.x + now.x - d.start.x, y: d.origin.y + now.y - d.start.y }, d.size, view);
    onMove(d.last, false);
  };

  const end = (e: ReactPointerEvent<HTMLElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    if (d.moved) {
      dragged.current = true;
      onMove(d.last, true);
    }
  };

  /** 방금 끌었으면 true 를 한 번 돌려줍니다(그 click 은 열기 · 닫기로 치지 않음) */
  const wasDragged = () => {
    const was = dragged.current;
    dragged.current = false;
    return was;
  };

  return { handlers: { onPointerDown, onPointerMove, onPointerUp: end, onPointerCancel: end }, wasDragged };
}
