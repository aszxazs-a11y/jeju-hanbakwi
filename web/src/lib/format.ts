// 화면 없이 테스트할 수 있는 작은 계산들을 모았습니다.

export type FallbackTone = "sea" | "green" | "sand";

// 사진이 없을 때 대체 그림의 색 계열을 고릅니다. (docs/design.md: 바다 = 틸, 오름·숲 = 초록, 그 밖 = 오렌지·모래)
export function pickFallbackTone(tags: string[]): FallbackTone {
  if (tags.includes("바다")) return "sea";
  if (tags.some((t) => t === "오름" || t.startsWith("숲"))) return "green";
  return "sand";
}
