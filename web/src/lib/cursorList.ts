// 이 파일이 하는 일: 커서로 나눠 받는 목록(docs/api.md "목록을 나눠 받기")을 이어 붙이는 순수 함수.
// 화면 없이 테스트할 수 있게 훅(useCursorList)과 따로 둡니다.
//
// 약속: 서버는 { items, next_cursor, total } 을 줍니다. next_cursor 가 null 이면 끝.
//       화면은 next_cursor 의 뜻을 풀지 않고 그대로 다음 요청의 cursor 에 넣습니다.

/** 서버가 주는 한 묶음. total 은 첫 묶음에서만 오고 이어지는 묶음에서는 null */
export type CursorPage<T> = { items: T[]; next_cursor: number | null; total?: number | null };

/** 화면이 들고 있는 목록: 지금까지 받은 것 + 다음 커서 + 첫 묶음의 전체 개수 */
export type ListState<T> = { items: T[]; next: number | null; total: number | null };

export const EMPTY_LIST: ListState<never> = { items: [], next: null, total: null };

type WithId = { id: number };

/** 첫 묶음: 받은 것으로 새로 시작합니다(검색어 · 필터를 바꿨을 때도 여기서 다시). */
export function firstPage<T>(page: CursorPage<T>): ListState<T> {
  return { items: page.items, next: page.next_cursor, total: page.total ?? null };
}

/** 이어지는 묶음: 뒤에 붙입니다. 같은 번호가 이미 있으면 빼서 두 번 붙지 않게 합니다. total 은 첫 값을 지킵니다. */
export function nextPage<T extends WithId>(state: ListState<T>, page: CursorPage<T>): ListState<T> {
  const seen = new Set(state.items.map((item) => item.id));
  const fresh = page.items.filter((item) => !seen.has(item.id));
  return { items: [...state.items, ...fresh], next: page.next_cursor, total: state.total };
}

/** 고친 줄 하나를 같은 자리에서 바꿉니다(목록을 다시 받지 않고). */
export function replaceById<T extends WithId>(state: ListState<T>, item: T): ListState<T> {
  return { ...state, items: state.items.map((old) => (old.id === item.id ? item : old)) };
}

/**
 * 새로 만든 줄을 더합니다. 번호가 가장 크므로 목록 맨 끝이 제자리입니다.
 * 아직 못 받은 묶음이 남아 있으면(next 가 있음) 나중에 "더 보기" 로 받을 때 자리에 오므로 지금은 개수만 늘립니다.
 */
export function addItem<T extends WithId>(state: ListState<T>, item: T): ListState<T> {
  const total = state.total === null ? null : state.total + 1;
  if (state.next !== null) return { ...state, total };
  return { ...state, items: [...state.items.filter((old) => old.id !== item.id), item], total };
}

export const hasMore = (state: ListState<unknown>) => state.next !== null;

/** 주소 뒤 ?a=1&b=2 를 만듭니다. 빈 값(undefined · null · "")은 빼서 서버 기본값을 쓰게 합니다. */
export function queryString(params: Record<string, string | number | boolean | null | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
}
