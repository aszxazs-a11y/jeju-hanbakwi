"""관리자 주소 (docs/api.md "관리자 주소"). 넘겨받은 사람이 배 정보 · 소식 카드를 직접 고칩니다.

이 파일의 모든 주소는 require_admin(관리자 암호 확인)을 먼저 지납니다 — 아래 APIRouter 의 dependencies.
주소는 받아서 services/admin.py · admin_ai.py 에 넘기고 돌려주기만 합니다. 지우는 주소는 없습니다(숨김으로 대신).
"""

from fastapi import APIRouter, Depends, HTTPException, Query, Request

from deps import admin_ai_quota, client_ip, get_admin_llm, require_admin
from repo import get_repo
from schemas import (
    AdminCheck, AdminLogList, AdminNowItem, AdminNowList, AdminVessel, AdminVesselList,
    AiProposal, AiRequest, NowCreate, NowPatch, VesselPatch,
)
from services import admin, admin_ai
from services.gemini import LlmError
from services.paging import DEFAULT_SIZE, MAX_SIZE

router = APIRouter(prefix="/admin", tags=["관리자"], dependencies=[Depends(require_admin)])

SIZE = Query(default=DEFAULT_SIZE, ge=1, le=MAX_SIZE)
CURSOR = Query(default=None, ge=0, description="앞 응답의 next_cursor. 처음에는 비움")


@router.get("/check", response_model=AdminCheck)
def check():
    """암호가 맞는지만 확인합니다(화면의 '들어가기')."""
    return {"ok": True}


# ---------- 배 ----------
@router.get("/vessels", response_model=AdminVesselList)
def list_vessels(q: str | None = None, hidden: bool | None = None, size: int = SIZE, cursor: int | None = CURSOR,
                 repo=Depends(get_repo)):
    return admin.list_vessels(repo, q, hidden, size, cursor)


@router.patch("/vessels/{vessel_id}", response_model=AdminVessel)
def patch_vessel(vessel_id: int, body: VesselPatch, request: Request, repo=Depends(get_repo)):
    return admin.patch_vessel(repo, vessel_id, body.model_dump(exclude_unset=True), who=client_ip(request))


# ---------- 소식 카드 ----------
@router.get("/now", response_model=AdminNowList)
def list_now(q: str | None = None, hidden: bool | None = None,
             year: str | None = Query(default=None, pattern=r"^20[2-3]\d$"),
             size: int = SIZE, cursor: int | None = CURSOR, repo=Depends(get_repo)):
    return admin.list_now(repo, q, hidden, year, size, cursor, admin=True)


@router.post("/now", response_model=AdminNowItem, status_code=201)
def create_now(body: NowCreate, request: Request, repo=Depends(get_repo)):
    return admin.create_now(repo, body.model_dump(), who=client_ip(request))


@router.patch("/now/{item_id}", response_model=AdminNowItem)
def patch_now(item_id: int, body: NowPatch, request: Request, repo=Depends(get_repo)):
    return admin.patch_now(repo, item_id, body.model_dump(exclude_unset=True), who=client_ip(request))


# ---------- 변경 기록 (언제 · 어디서 · 무엇을) ----------
@router.get("/log", response_model=AdminLogList)
def list_log(size: int = SIZE, cursor: int | None = CURSOR, repo=Depends(get_repo)):
    """최근 변경부터. 이어 받을 때는 앞 응답의 next_cursor."""
    return admin.list_log(repo, size, cursor)


# ---------- AI 에게 시키기 (제안만, 저장은 사람이) ----------
@router.post("/ai", response_model=AiProposal, dependencies=[Depends(admin_ai_quota)])
def ai(body: AiRequest, repo=Depends(get_repo), llm=Depends(get_admin_llm)):
    try:
        return admin_ai.propose(body.instruction, llm, repo)
    except LlmError as e:
        raise HTTPException(status_code=502, detail=str(e)) from e
