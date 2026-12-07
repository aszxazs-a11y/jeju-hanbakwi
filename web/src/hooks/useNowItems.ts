"use client";

// 이 파일이 하는 일: 홈 "트윈쉽스는 지금" 카드를 서버(GET /now)에서 받습니다. 관리자가 /admin 에서 고친 내용이 여기로 옵니다.
// 서버에 닿지 못하거나 받는 중에는 화면이 비지 않도록 처음 카드 6장(lib/twinships.ts 의 FALLBACK_NOW)을 보여 줍니다.
import { useCallback } from "react";
import { getNow } from "@/lib/api";
import { FALLBACK_NOW } from "@/lib/twinships";
import { useCursorList } from "./useCursorList";

export function useNowItems() {
  const fetchPage = useCallback((cursor: number | null) => getNow(cursor), []);
  const list = useCursorList(fetchPage);
  const fromServer = !list.loading && !list.error;
  return {
    items: fromServer ? list.items : FALLBACK_NOW,
    fromServer,
    error: list.error,
    hasMore: fromServer && list.hasMore,
    loadingMore: list.loadingMore,
    moreError: list.moreError,
    loadMore: list.loadMore,
  };
}
