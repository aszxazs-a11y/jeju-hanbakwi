"""주고받는 자료의 모양. docs/api.md 와 같아야 합니다."""

from pydantic import BaseModel, Field


class Spot(BaseModel):
    id: int
    title: str
    category: str
    area: str
    address: str = ""
    lat: float | None = None
    lng: float | None = None
    image_url: str | None = None
    image_credit: str | None = None       # 사진 출처 표시 (저작자 · 라이선스)
    image_source_url: str | None = None   # 사진 원본 설명 쪽 주소
    overview: str = ""
    one_liner: str = ""
    theme_tags: list[str] = []
    indoor: bool = False


class SpotList(BaseModel):
    items: list[Spot]
    total: int
    page: int
    size: int


class Meta(BaseModel):
    themes: list[str]
    areas: list[str]
    categories: list[str]


# ---------- 내 주제: 제주 특수선 장면 (docs/api.md 아래쪽) ----------

class Vessel(BaseModel):
    id: int
    slug: str
    name: str
    role: str = ""
    why: str = ""
    assumed_length_m: float | None = None   # 개념 도면용 가정 치수 (실제 설계 아님)
    assumed_beam_m: float | None = None
    image_url: str | None = None
    image_credit: str | None = None
    source_url: str | None = None
    model_url: str | None = None


class Scene(BaseModel):
    id: int
    vessel_id: int
    title: str
    port_name: str
    address: str = ""
    area: str
    lat: float                               # 포구에서 바다 쪽으로 띄운 가상 위치
    lng: float
    port_lat: float | None = None
    port_lng: float | None = None
    one_liner: str = ""
    image_url: str | None = None
    image_credit: str | None = None
    image_source_url: str | None = None
    data_source: str = ""


class SceneList(BaseModel):
    items: list[Scene]
    total: int
    page: int
    size: int


class SceneDetail(Scene):
    vessel: Vessel
