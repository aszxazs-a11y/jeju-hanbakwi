"""주고받는 자료의 모양. docs/api.md 와 같아야 합니다."""

from typing import Literal

from pydantic import BaseModel, Field, model_validator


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


# ---------- 배 설계 상담 챗봇 (POST /chat) ----------

class ChatMessage(BaseModel):
    role: Literal["user", "model"]                    # user = 사람, model = 챗봇
    text: str = Field(min_length=1, max_length=500)   # 한 번에 너무 긴 글은 받지 않음(비용 · 남용 막기)


class ChatRequest(BaseModel):
    messages: list[ChatMessage] = Field(min_length=1, max_length=20)
    vessel_slug: str | None = Field(default=None, max_length=40)   # 화면에서 지금 보고 있는 배

    @model_validator(mode="after")
    def last_is_user(self):
        if self.messages[-1].role != "user":
            raise ValueError("마지막 메시지는 사람(user)의 질문이어야 합니다.")
        return self


class ToolUse(BaseModel):
    name: str
    args: dict = {}


class ChatReply(BaseModel):
    reply: str
    tools: list[ToolUse] = []
    model: str
    elapsed_ms: int
