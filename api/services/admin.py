"""관리자 모드의 일: 목록(커서) · 배 고치기 · 소식 카드 추가 / 고치기 (docs/api.md "관리자 주소").

지우기는 없습니다. 숨김(hidden)으로 대신해 언제든 되돌릴 수 있게 합니다.
사람이 화면에서 고칠 때도, AI 제안을 '적용' 할 때도 이 함수들을 지나므로 규칙이 한 곳에 있습니다.
"""

import logging

from services import now
from services.errors import ServiceError
from services.paging import clean_query, cut

log = logging.getLogger("security")

# 기록에 적는 칸 이름(사람이 읽는 말). 웹 lib/adminForms.ts 의 FIELD_NAMES 와 같은 말을 씁니다.
FIELD_NAMES = {
    "name": "배 이름", "role": "하는 일", "why": "필요한 까닭", "assumed_length_m": "가정 길이", "assumed_beam_m": "가정 폭",
    "image_credit": "그림 출처", "source_url": "출처 주소", "hidden": "숨김",
    "year": "연도", "tag": "꼬리표", "title": "제목", "body": "내용", "link": "링크", "video": "영상",
}


def summarize(name: str, changes: dict) -> str:
    """기록 한 줄: 이름 + 무엇을 바꿨는지. 숨김은 방향(숨김 / 보이기)까지, 나머지는 칸 이름만(긴 글을 통째로 적지 않음)."""
    parts = []
    for key in changes:
        if key == "hidden":
            parts.append("숨김" if changes[key] else "다시 보이기")
        else:
            parts.append(FIELD_NAMES.get(key, key))
    return f"{name} — {' · '.join(parts)}" if parts else name


def record(repo, who: str, action: str, target: str, target_id: int, summary: str) -> None:
    """변경 기록을 남깁니다. 기록을 못 남겨도(표가 아직 없음 등) 저장은 그대로 되게 오류를 삼키고 서버 로그에만 적습니다."""
    try:
        repo.insert_admin_log({"action": action, "target": target, "target_id": target_id, "summary": summary[:300], "who": who})
    except Exception as e:  # noqa: BLE001 — 기록 실패가 관리자 저장을 막으면 안 됨
        log.warning("관리자 변경 기록 실패 %s %s#%s (%s)", action, target, target_id, type(e).__name__)


def list_log(repo, size: int, cursor: int | None) -> dict:
    """최근 변경부터. 커서는 '이 번호보다 앞(작은 번호)'."""
    try:
        rows = repo.page_admin_log(before=cursor, limit=size + 1)
        total = repo.count_admin_log() if cursor is None else None
    except Exception as e:  # noqa: BLE001 — 기록 표를 아직 만들지 않은 DB
        log.warning("관리자 변경 기록 읽기 실패 (%s)", type(e).__name__)
        raise ServiceError(503, "변경 기록을 읽지 못했어요. DB 에 supabase/migrations/005_admin_log.sql 을 실행했는지 확인해 주세요.") from e
    items, next_cursor = cut(rows, size)
    return {"items": items, "next_cursor": next_cursor, "total": total}


def page(fetch, count, size: int, cursor: int | None, **filters) -> dict:
    """커서 목록 한 묶음. fetch/count 는 repo 의 page_* / count_* 함수. total 은 첫 묶음에서만 셉니다."""
    rows = fetch(after=cursor, limit=size + 1, **filters)
    items, next_cursor = cut(rows, size)
    total = count(**filters) if cursor is None else None
    return {"items": items, "next_cursor": next_cursor, "total": total}


def list_vessels(repo, q: str | None, hidden: bool | None, size: int, cursor: int | None) -> dict:
    return page(repo.page_vessels, repo.count_vessels, size, cursor, q=clean_query(q), hidden=hidden)


def patch_vessel(repo, vessel_id: int, changes: dict, who: str = "") -> dict:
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
    saved = repo.update_vessel(vessel_id, changes)
    record(repo, who, "update", "vessel", vessel_id, summarize(saved.get("name") or vessel["name"], changes))
    return saved


def list_now(repo, q: str | None, hidden: bool | None, year: str | None, size: int, cursor: int | None,
             admin: bool) -> dict:
    result = page(repo.page_now, repo.count_now, size, cursor, q=clean_query(q), hidden=hidden, year=year)
    result["items"] = [now.to_api(row, admin=admin) for row in result["items"]]
    return result


def create_now(repo, data: dict, who: str = "") -> dict:
    saved = repo.insert_now(now.to_row(data))
    record(repo, who, "create", "now", saved["id"], f"{saved['title']} — 새 카드")
    return now.to_api(saved, admin=True)


def patch_now(repo, item_id: int, changes: dict, who: str = "") -> dict:
    if not changes:
        raise ServiceError(400, "고칠 칸을 하나 이상 보내 주세요.")
    if repo.get_now(item_id) is None:
        raise ServiceError(404, "그 번호의 소식 카드가 없어요.")
    saved = repo.update_now(item_id, now.to_row(changes))
    record(repo, who, "update", "now", item_id, summarize(saved["title"], changes))
    return now.to_api(saved, admin=True)
