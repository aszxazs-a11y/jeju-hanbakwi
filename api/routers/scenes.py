"""내 주제 주소: 제주 특수선(vessels)과 장면(scenes). 누구나 볼 수 있습니다.

관리자가 숨긴 배는 여기서 빠집니다(repo.list_vessels · get_vessel 의 기본값). 장면 목록은 커서로 나눠 줍니다.

주소는 받아서 repo 에 넘기고 돌려주기만 합니다. (계산 · DB 질의는 여기 쓰지 않음)
"""

from fastapi import APIRouter, Depends, HTTPException, Query

from repo import get_repo
from schemas import SceneDetail, SceneList, Vessel
from services.admin import page
from services.paging import DEFAULT_SIZE, MAX_SIZE

router = APIRouter(tags=["특수선 장면"])


@router.get("/vessels", response_model=list[Vessel])
def list_vessels(repo=Depends(get_repo)):
    return repo.list_vessels()


@router.get("/vessels/{vessel_id}", response_model=Vessel)
def get_vessel(vessel_id: int, repo=Depends(get_repo)):
    vessel = repo.get_vessel(vessel_id)
    if vessel is None:
        raise HTTPException(status_code=404, detail="특수선을 찾을 수 없습니다.")
    return vessel


@router.get("/scenes", response_model=SceneList)
def list_scenes(
    vessel: str | None = Query(default=None, description="배 이름표(slug). 예: debris_drone"),
    size: int = Query(default=DEFAULT_SIZE, ge=1, le=MAX_SIZE),
    cursor: int | None = Query(default=None, ge=0, description="앞 응답의 next_cursor. 처음에는 비움"),
    repo=Depends(get_repo),
):
    return page(repo.page_scenes, repo.count_scenes, size, cursor, vessel_slug=vessel)


@router.get("/scenes/{scene_id}", response_model=SceneDetail)
def get_scene(scene_id: int, repo=Depends(get_repo)):
    scene = repo.get_scene(scene_id)
    if scene is None:
        raise HTTPException(status_code=404, detail="장면을 찾을 수 없습니다.")
    return scene
