"""커서 페이징의 계산 (docs/api.md "목록을 나눠 받기"). DB 없이 테스트할 수 있게 순수 함수로 둡니다.

방식: 번호(id) 순으로 "커서(마지막으로 받은 번호)보다 큰 것"을 size + 1 개 받아 옵니다.
      size 보다 하나 더 왔으면 다음 묶음이 있다는 뜻 → 이번 묶음의 마지막 번호가 next_cursor.
      (전체 개수를 세지 않고도 끝인지 알 수 있습니다)
"""

import re

MAX_SIZE = 50        # 한 번에 받는 개수 상한 (주소의 Query(le=...) 와 같음)
DEFAULT_SIZE = 20
MAX_QUERY = 40       # 검색어 길이 상한


def cut(rows: list[dict], size: int) -> tuple[list[dict], int | None]:
    """size + 1 개까지 받아 온 줄을 (이번 묶음, next_cursor) 로 나눕니다."""
    items = rows[:size]
    has_more = len(rows) > size
    return items, (items[-1]["id"] if has_more and items else None)


def clean_query(q: str | None) -> str:
    """검색어에서 DB 필터 문법을 깨는 글자(쉼표 · 괄호 · % · * 등)를 빼고 줄입니다.

    Supabase(PostgREST) 의 or 필터는 "name.ilike.%q%,role.ilike.%q%" 처럼 쉼표 · 괄호로 조건을 나눕니다.
    검색어에 그런 글자가 있으면 조건이 바뀔 수 있어, 글자 · 숫자 · 빈칸 · 가운뎃점 · 하이픈만 남깁니다.
    """
    text = re.sub(r"[^\w\s·\-]", " ", q or "")
    return " ".join(text.split())[:MAX_QUERY]
