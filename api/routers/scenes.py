"""내 주제 주소: 제주 특수선(vessels)과 장면(scenes). 누구나 볼 수 있습니다.

주소는 받아서 repo 에 넘기고 돌려주기만 합니다. (계산 · DB 질의는 여기 쓰지 않음)
"""

from fastapi import APIRouter, Depends, HTTPException, Query

from repo import get_repo
from schemas import SceneDetail, SceneList, Vessel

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
    page: int = Query(default=1, ge=1),
    size: int = Query(default=20, ge=1, le=50),
    repo=Depends(get_repo),
):
    items, total = repo.list_scenes(page=page, size=size, vessel_slug=vessel)
    return {"items": items, "total": total, "page": page, "size": size}


@router.get("/scenes/{scene_id}", response_model=SceneDetail)
def get_scene(scene_id: int, repo=Depends(get_repo)):
    scene = repo.get_scene(scene_id)
    if scene is None:
        raise HTTPException(status_code=404, detail="장면을 찾을 수 없습니다.")
    return scene
