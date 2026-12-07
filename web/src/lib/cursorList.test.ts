// 커서 목록 이어 붙이기 (수업 D6-2 체크리스트를 화면 없이 확인)
import { describe, expect, it } from "vitest";
import { EMPTY_LIST, addItem, firstPage, hasMore, nextPage, queryString, replaceById } from "./cursorList";

const rows = (...ids: number[]) => ids.map((id) => ({ id, name: `#${id}` }));

describe("cursorList", () => {
  it("첫 묶음은 새로 시작하고 total 을 기억한다", () => {
    const s = firstPage({ items: rows(1, 2), next_cursor: 2, total: 5 });
    expect(s).toEqual({ items: rows(1, 2), next: 2, total: 5 });
    expect(hasMore(s)).toBe(true);
  });

  it("이어지는 묶음은 뒤에 붙이고 total 은 첫 값을 지킨다 (끝까지 받으면 개수가 맞다)", () => {
    let s = firstPage({ items: rows(1, 2), next_cursor: 2, total: 5 });
    s = nextPage(s, { items: rows(3, 4), next_cursor: 4, total: null });
    s = nextPage(s, { items: rows(5), next_cursor: null, total: null });
    expect(s.items.map((r) => r.id)).toEqual([1, 2, 3, 4, 5]);
    expect(s.total).toBe(5);
    expect(hasMore(s)).toBe(false); // next_cursor 가 null → 더 보기 숨김
  });

  it("같은 묶음이 두 번 와도 두 번 붙지 않는다 (더 보기 빠르게 두 번)", () => {
    const s = firstPage({ items: rows(1, 2), next_cursor: 2, total: 4 });
    const page = { items: rows(3, 4), next_cursor: null, total: null };
    expect(nextPage(nextPage(s, page), page).items.map((r) => r.id)).toEqual([1, 2, 3, 4]);
  });

  it("고친 줄은 제자리에서 바뀐다", () => {
    const s = firstPage({ items: rows(1, 2), next_cursor: null, total: 2 });
    expect(replaceById(s, { id: 2, name: "고침" }).items[1].name).toBe("고침");
  });

  it("새 줄은 끝까지 받은 목록이면 끝에 붙고, 남은 묶음이 있으면 개수만 는다", () => {
    const done = firstPage({ items: rows(1), next_cursor: null, total: 1 });
    expect(addItem(done, { id: 9, name: "새" })).toEqual({ items: [...rows(1), { id: 9, name: "새" }], next: null, total: 2 });
    const partial = firstPage({ items: rows(1), next_cursor: 1, total: 3 });
    expect(addItem(partial, { id: 9, name: "새" })).toEqual({ ...partial, total: 4 });
    expect(addItem(EMPTY_LIST as never, { id: 1 }).total).toBeNull();
  });

  it("처음 요청에는 cursor 를 보내지 않고, 이어지는 요청에는 같은 조건을 붙인다", () => {
    expect(queryString({ q: "", hidden: null, size: 20, cursor: null })).toBe("?size=20");
    expect(queryString({ q: "해녀", hidden: false, size: 20, cursor: 20 })).toBe(
      `?q=${encodeURIComponent("해녀")}&hidden=false&size=20&cursor=20`,
    );
    expect(queryString({})).toBe("");
  });
});
