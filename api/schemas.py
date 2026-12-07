"""주고받는 자료의 모양. docs/api.md 와 같아야 합니다."""

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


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
    """커서로 나눠 받는 목록 (docs/api.md "목록을 나눠 받기"). total 은 첫 묶음에서만."""
    items: list[Scene]
    next_cursor: int | None
    total: int | None = None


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


# ---------- 관리자 모드 (12-07, docs/api.md "관리자 주소") ----------
# 사람이 넣은 값도, AI 가 제안한 값도 이 모양으로 똑같이 검사합니다.

HTTPS = r"^https://\S+$"   # 주소는 https:// 로 시작하고 빈칸이 없어야 함


def _no_null(model: BaseModel, nullable: set[str]) -> BaseModel:
    """고치기(PATCH)에서 비울 수 없는 칸에 null 을 보냈으면 막습니다. (보낸 칸만 고치므로 '안 보냄' 과 'null' 은 다름)"""
    for name in model.model_fields_set:
        if name not in nullable and getattr(model, name) is None:
            raise ValueError(f"{name} 칸은 비울 수 없어요.")
    return model


class AdminVessel(Vessel):
    hidden: bool = False
    updated_at: str | None = None


class AdminVesselList(BaseModel):
    items: list[AdminVessel]
    next_cursor: int | None
    total: int | None = None


class VesselPatch(BaseModel):
    """배 고치기. 보낸 칸만 고칩니다. (배 추가 · 삭제는 없음: 3D 모형 · 도면 코드가 함께 필요)"""
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")

    name: str | None = Field(default=None, min_length=1, max_length=30)
    role: str | None = Field(default=None, min_length=1, max_length=300)
    why: str | None = Field(default=None, min_length=1, max_length=400)
    assumed_length_m: float | None = Field(default=None, ge=3, le=120)
    assumed_beam_m: float | None = Field(default=None, ge=1, le=40)
    image_credit: str | None = Field(default=None, max_length=200)
    source_url: str | None = Field(default=None, pattern=HTTPS, max_length=500)
    hidden: bool | None = None

    @model_validator(mode="after")
    def keep_required(self):
        return _no_null(self, {"image_credit", "source_url"})


class NowLink(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")

    href: str = Field(pattern=HTTPS, max_length=500)
    kind: Literal["news", "official", "video"]
    label: str = Field(min_length=1, max_length=60)


class NowItem(BaseModel):
    """홈 "트윈쉽스는 지금" 카드 하나."""
    id: int
    year: str
    tag: str
    title: str
    body: str
    link: NowLink
    video: NowLink | None = None


class AdminNowItem(NowItem):
    hidden: bool = False
    updated_at: str | None = None


class NowList(BaseModel):
    items: list[NowItem]
    next_cursor: int | None
    total: int | None = None


class AdminNowList(BaseModel):
    items: list[AdminNowItem]
    next_cursor: int | None
    total: int | None = None


def _video_kind(video: NowLink | None) -> NowLink | None:
    if video is not None and video.kind != "video":
        raise ValueError("영상 단추(video)의 kind 는 video 여야 해요.")
    return video


class NowCreate(BaseModel):
    """소식 카드 추가. 필수: year · tag · title · body · link"""
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")

    year: str = Field(pattern=r"^20[2-3]\d$")
    tag: str = Field(min_length=1, max_length=20)
    title: str = Field(min_length=1, max_length=40)
    body: str = Field(min_length=1, max_length=200)
    link: NowLink
    video: NowLink | None = None
    hidden: bool = False

    _video = field_validator("video")(_video_kind)


class NowPatch(BaseModel):
    """소식 카드 고치기. 보낸 칸만 고칩니다. video 에 null 을 보내면 영상 단추를 뺍니다."""
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")

    year: str | None = Field(default=None, pattern=r"^20[2-3]\d$")
    tag: str | None = Field(default=None, min_length=1, max_length=20)
    title: str | None = Field(default=None, min_length=1, max_length=40)
    body: str | None = Field(default=None, min_length=1, max_length=200)
    link: NowLink | None = None
    video: NowLink | None = None
    hidden: bool | None = None

    _video = field_validator("video")(_video_kind)

    @model_validator(mode="after")
    def keep_required(self):
        return _no_null(self, {"video"})


class AdminCheck(BaseModel):
    ok: bool


class AdminLogItem(BaseModel):
    """관리자 변경 기록 한 줄: 언제 · 어디서 · 무엇을."""
    id: int
    at: str
    action: Literal["create", "update"]
    target: Literal["vessel", "now"]
    target_id: int
    summary: str
    who: str = ""


class AdminLogList(BaseModel):
    items: list[AdminLogItem]
    next_cursor: int | None
    total: int | None = None


class AiRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    instruction: str = Field(min_length=1, max_length=4000)


class AiAction(BaseModel):
    op: Literal["create_now", "update_now", "update_vessel"]
    target_id: int | None = None      # 고칠 카드 · 배 번호 (추가면 null)
    data: dict                        # POST · PATCH 에 그대로 보낼 값
    before: dict | None = None        # 고치기 전 값 (화면에서 바뀌는 부분을 보여 주려고)


class AiProposal(BaseModel):
    summary: str
    actions: list[AiAction]
    dropped: list[str] = []
    model: str
    elapsed_ms: int
