// 챗봇 대화창이 "이 배" 로 알아들을 배 — 쇼룸(홈)이 지금 보고 있는 배를 여기에 적고, 오른쪽 아래 ChatWidget 이 읽습니다.
// 두 화면 조각이 레이아웃의 다른 자리에 있어서, 아주 작은 저장소(구독 · 읽기 · 쓰기)로 이어 줍니다.

export type ChatVessel = { slug: string; name: string } | null;

let current: ChatVessel = null;
const listeners = new Set<() => void>();

export function getChatVessel(): ChatVessel {
  return current;
}

/** 보고 있는 배를 바꿉니다(같은 배면 알리지 않음). 쇼룸을 떠나면 null */
export function setChatVessel(next: ChatVessel) {
  if (current?.slug === next?.slug && current?.name === next?.name) return;
  current = next;
  listeners.forEach((on) => on());
}

/** React useSyncExternalStore 에 넣는 구독 함수 */
export function subscribeChatVessel(on: () => void) {
  listeners.add(on);
  return () => {
    listeners.delete(on);
  };
}
