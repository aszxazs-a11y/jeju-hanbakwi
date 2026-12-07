"""트윈쉽스 소식 카드(홈 "트윈쉽스는 지금"). 누구나 볼 수 있고, 숨긴 카드는 빠집니다.

고치는 주소는 routers/admin.py 에 있습니다. 주소는 받아서 services 에 넘기고 돌려주기만 합니다.
"""

from fastapi import APIRouter, Depends, Query

from repo import get_repo
from schemas import NowList
from services.admin import list_now
from services.paging import DEFAULT_SIZE, MAX_SIZE

router = APIRouter(tags=["트윈쉽스 소식"])


@router.get("/now", response_model=NowList)
def now_items(
    year: str | None = Query(default=None, pattern=r"^20[2-3]\d$", description="예: 2026"),
    size: int = Query(default=DEFAULT_SIZE, ge=1, le=MAX_SIZE),
    cursor: int | None = Query(default=None, ge=0, description="앞 응답의 next_cursor. 처음에는 비움"),
    repo=Depends(get_repo),
):
    return list_now(repo, q=None, hidden=False, year=year, size=size, cursor=cursor, admin=False)
