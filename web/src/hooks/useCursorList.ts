"use client";

// 이 파일이 하는 일: 커서로 나눠 받는 목록을 불러오고 "더 보기" 로 이어 받는 훅.
// (docs/api.md "목록을 나눠 받기" · 수업 D6-2 체크리스트)
//  - 처음 요청은 cursor 없이(null) 보냅니다.
//  - fetchPage 가 바뀌면(= 검색어 · 필터가 바뀌면) 받은 목록과 커서를 버리고 처음부터 받습니다.
//    그래서 fetchPage 는 useCallback 으로 감싸고, 검색어 · 필터를 그 안에 넣어 이어지는 요청에도 같은 조건이 붙게 합니다.
//  - "더 보기" 를 빠르게 두 번 눌러도 요청은 하나만 갑니다(진행 중이면 무시 + 같은 번호는 nextPage 가 걸러 냄).
// 이어 붙이는 계산은 lib/cursorList.ts 의 순수 함수가 합니다.
import { useCallback, useEffect, useRef, useState } from "react";
import { errorMessage } from "@/lib/api";
import {
  EMPTY_LIST, addItem, firstPage, hasMore, nextPage, replaceById,
  type CursorPage, type ListState,
} from "@/lib/cursorList";

type Fetch<T> = (cursor: number | null) => Promise<CursorPage<T>>;
type State<T> = {
  source: Fetch<T>; // 이 결과를 만든 fetchPage (바뀌었으면 옛 결과)
  tick: number; // reload() 횟수
  list: ListState<T>;
  error: string | null; // 첫 묶음 오류
  moreError: string | null; // 더 보기 오류(받은 목록은 그대로 둠)
  loadingMore: boolean;
};

export function useCursorList<T extends { id: number }>(fetchPage: Fetch<T>) {
  const [state, setState] = useState<State<T> | null>(null);
  const [tick, setTick] = useState(0);
  const busy = useRef(false); // 더 보기 진행 중

  useEffect(() => {
    let cancelled = false; // 조건이 바뀌었거나 화면을 떠났으면 늦게 온 응답을 버림
    fetchPage(null).then(
      (page) => !cancelled && setState({ source: fetchPage, tick, list: firstPage(page), error: null, moreError: null, loadingMore: false }),
      (error) => !cancelled && setState({ source: fetchPage, tick, list: EMPTY_LIST, error: errorMessage(error), moreError: null, loadingMore: false }),
    );
    return () => {
      cancelled = true;
    };
  }, [fetchPage, tick]);

  const fresh = state !== null && state.source === fetchPage && state.tick === tick ? state : null;
  const list: ListState<T> = fresh?.list ?? EMPTY_LIST;

  const loadMore = useCallback(() => {
    if (!fresh || busy.current || !hasMore(fresh.list)) return;
    busy.current = true;
    const source = fresh.source;
    const same = (s: State<T> | null): s is State<T> => s !== null && s.source === source; // 그사이 조건이 바뀌면 버림
    setState((s) => (same(s) ? { ...s, loadingMore: true, moreError: null } : s));
    fetchPage(fresh.list.next)
      .then(
        (page) => setState((s) => (same(s) ? { ...s, list: nextPage(s.list, page), loadingMore: false } : s)),
        (error) => setState((s) => (same(s) ? { ...s, moreError: errorMessage(error), loadingMore: false } : s)),
      )
      .finally(() => {
        busy.current = false;
      });
  }, [fresh, fetchPage]);

  /** 목록을 다시 받지 않고 한 줄을 바꾸거나 더합니다(고치기 · 추가 뒤) */
  const update = useCallback((item: T) => setState((s) => (s ? { ...s, list: replaceById(s.list, item) } : s)), []);
  const add = useCallback((item: T) => setState((s) => (s ? { ...s, list: addItem(s.list, item) } : s)), []);

  return {
    loading: fresh === null,
    items: list.items,
    total: list.total,
    hasMore: hasMore(list),
    error: fresh?.error ?? null,
    moreError: fresh?.moreError ?? null,
    loadingMore: fresh?.loadingMore ?? false,
    loadMore,
    reload: () => setTick((n) => n + 1),
    update,
    add,
  };
}

/** 목록 훅이 돌려주는 모양 (부품에 넘길 때 씀) */
export type CursorList<T extends { id: number }> = ReturnType<typeof useCursorList<T>>;
