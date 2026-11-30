import type { MenuEntry } from "./types";

export type SourceBadge = { label: string; tone: "ok" | "warn" };

// 확인하지 않은 설명을 확인한 것처럼 보이지 않게, 출처가 있을 때만 "출처 확인됨" 으로 보여 줍니다.
export function sourceBadge(entry: Pick<MenuEntry, "source">): SourceBadge {
  const source = entry.source?.trim();
  return source ? { label: "출처 확인됨", tone: "ok" } : { label: "출처 확인 전", tone: "warn" };
}
