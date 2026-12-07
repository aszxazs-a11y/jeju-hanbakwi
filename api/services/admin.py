"""관리자 모드의 일: 목록(커서) · 배 고치기 · 소식 카드 추가 / 고치기 (docs/api.md "관리자 주소").

지우기는 없습니다. 숨김(hidden)으로 대신해 언제든 되돌릴 수 있게 합니다.
사람이 화면에서 고칠 때도, AI 제안을 '적용' 할 때도 이 함수들을 지나므로 규칙이 한 곳에 있습니다.
"""

from services import now
from services.errors import ServiceError
from services.paging import clean_query, cut


def page(fetch, count, size: int, cursor: int | None, **filters) -> dict:
    """커서 목록 한 묶음. fetch/count 는 repo 의 page_* / count_* 함수. total 은 첫 묶음에서만 셉니다."""
    rows = fetch(after=cursor, limit=size + 1, **filters)
    items, next_cursor = cut(rows, size)
    total = count(**filters) if cursor is None else None
    return {"items": items, "next_cursor": next_cursor, "total": total}


def list_vessels(repo, q: str | None, hidden: bool | None, size: int, cursor: int | None) -> dict:
    return page(repo.page_vessels, repo.count_vessels, size, cursor, q=clean_query(q), hidden=hidden)


def patch_vessel(repo, vessel_id: int, changes: dict) -> dict:
    if not changes:
        raise ServiceError(400, "고칠 칸을 하나 이상 보내 주세요.")
    vessel = repo.get_vessel(vessel_id, include_hidden=True)
    if vessel is None:
        raise ServiceError(404, "그 번호의 배가 없어요.")
    if changes.get("hidden") is True and not vessel.get("hidden"):
        visible = repo.list_vessels()
        if len(visible) <= 1:
            # 쇼룸이 텅 비면 손님이 볼 것이 없으므로, 마지막 한 척은 숨기지 못하게 합니다.
            raise ServiceError(400, "보이는 배가 하나는 있어야 해요. 다른 배를 먼저 보이게 한 뒤 숨겨 주세요.")
    return repo.update_vessel(vessel_id, changes)


def list_now(repo, q: str | None, hidden: bool | None, year: str | None, size: int, cursor: int | None,
             admin: bool) -> dict:
    result = page(repo.page_now, repo.count_now, size, cursor, q=clean_query(q), hidden=hidden, year=year)
    result["items"] = [now.to_api(row, admin=admin) for row in result["items"]]
    return result


def create_now(repo, data: dict) -> dict:
    return now.to_api(repo.insert_now(now.to_row(data)), admin=True)


def patch_now(repo, item_id: int, changes: dict) -> dict:
    if not changes:
        raise ServiceError(400, "고칠 칸을 하나 이상 보내 주세요.")
    if repo.get_now(item_id) is None:
        raise ServiceError(404, "그 번호의 소식 카드가 없어요.")
    return now.to_api(repo.update_now(item_id, now.to_row(changes)), admin=True)
