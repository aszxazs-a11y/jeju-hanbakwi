// 3D 화면 위에서도 페이지가 스크롤되게 하는 작은 도우미(쇼룸 · 전기 관광선 구성안이 함께 씀).
// OrbitControls 는 휠을 모두 가져가 확대에 쓰고, 터치도 모두 막습니다(touch-action: none).
// 그러면 화면의 대부분이 3D 인 페이지에서 아래로 내려갈 수 없어서(스크롤 덫), 지도 서비스처럼 나눕니다:
//  - 그냥 휠 = 페이지 스크롤, Ctrl(⌘) + 휠 = 확대
//  - 한 손가락 세로 끌기 = 페이지 스크롤, 가로 끌기 = 돌려 보기, 두 손가락 = 확대

/** 확대하려는 휠인지(Ctrl 또는 ⌘ 를 누른 휠. 트랙패드 두 손가락 벌리기도 브라우저가 Ctrl + 휠로 알려 줍니다) */
export const wantsZoom = (e: { ctrlKey: boolean; metaKey: boolean }) => e.ctrlKey || e.metaKey;

type WheelTarget = Pick<HTMLElement, "addEventListener" | "removeEventListener">;

/**
 * 그냥 휠은 OrbitControls 에 닿기 전에 멈춰 페이지가 스크롤되게 합니다. OrbitControls 를 만들기 "전에" 불러야 합니다.
 * onPlainWheel = 그냥 휠을 굴렸을 때(확대 방법 안내를 잠깐 띄우는 데 씀). 돌려주는 함수로 정리합니다.
 */
export function letPageScroll(canvas: WheelTarget, onPlainWheel?: () => void) {
  const onWheel = (e: Event) => {
    if (wantsZoom(e as WheelEvent)) return;
    e.stopImmediatePropagation(); // preventDefault 는 부르지 않음 → 브라우저가 페이지를 스크롤
    onPlainWheel?.();
  };
  canvas.addEventListener("wheel", onWheel, { capture: true, passive: true });
  return () => canvas.removeEventListener("wheel", onWheel, { capture: true });
}

/** 한 손가락 세로 끌기는 브라우저(페이지 스크롤)에 맡깁니다. OrbitControls 를 만든 "뒤에" 불러야 합니다(만들 때 none 으로 덮어씀) */
export function allowTouchScroll(canvas: { style: { touchAction: string } }) {
  canvas.style.touchAction = "pan-y";
}

/** 그냥 휠을 굴렸을 때 잠깐 보여 주는 안내 */
export const ZOOM_HINT = "확대는 Ctrl(⌘) + 휠, 폰은 두 손가락";
