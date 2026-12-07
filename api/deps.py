"""주소(라우터)들이 함께 쓰는 "주입할 것"들. (의존성 주입)

FastAPI 의 Depends(...) 에 넣는 함수입니다. 주소는 "무엇이 필요한지"만 적고,
실제로 무엇을 줄지는 여기서 정합니다. 그래서 테스트에서는 가짜로 바꿔 끼울 수 있습니다.

  DB      → repo.get_repo
  Gemini  → get_llm (챗봇) · get_admin_llm (관리자 AI)
  사용량 제한 → chat_quota · admin_ai_quota
  관리자 확인 → require_admin (12-07)

앞으로 주소들이 함께 쓸 것이 생기면 여기에 함수를 더합니다.
"""

import hmac
import logging

from fastapi import Depends, Header, HTTPException, Request

from config import settings
from repo import get_repo
from services.gemini import GeminiClient
from services.limits import FailureGuard, RateLimiter

# 보안 기록: 누가(IP) 언제 관리자 문을 두드렸다 실패했는지 남깁니다(서버 로그). 암호 값은 절대 적지 않습니다.
security_log = logging.getLogger("security")

ADMIN_TOKEN_MIN = 12   # 이보다 짧은 암호는 쉽게 맞힐 수 있어 관리자 모드를 켜지 않습니다


def client_ip(request: Request) -> str:
    """요청한 사람의 주소. (Vercel 뒤에서는 X-Forwarded-For 의 첫 주소가 사용자)"""
    # Vercel 이 직접 적어 주는 값(x-vercel-forwarded-for · x-real-ip)을 먼저 믿습니다. 요청한 쪽이 지어낼 수 없는 값입니다.
    for name in ("x-vercel-forwarded-for", "x-real-ip", "x-forwarded-for"):
        value = request.headers.get(name, "").split(",")[0].strip()
        if value:
            return value
    return request.client.host if request.client else "unknown"


def _gemini(max_tokens: int) -> GeminiClient:
    if not settings.gemini_api_key:
        raise HTTPException(status_code=503, detail="서버에 GEMINI_API_KEY 가 없어 AI 를 쓸 수 없어요.")
    return GeminiClient(settings.gemini_api_key, settings.gemini_model, max_tokens=max_tokens)


def get_llm() -> GeminiClient:
    """챗봇이 쓸 Gemini. 키가 없으면 503(서버 설정 문제) — 화면은 '지금은 챗봇을 쓸 수 없어요' 를 보여 줍니다."""
    return _gemini(1024)


def get_admin_llm() -> GeminiClient:
    """관리자 AI 가 쓸 Gemini. 제안 여러 개를 한 번에 쓰므로 답 길이를 넉넉히."""
    return _gemini(4096)


# 셈판들. 숫자는 DB(rate_counts)에 세고, DB 에 세지 못할 때만 이 서버의 메모리에 셉니다(services/limits.py)
chat_limiter = RateLimiter()
admin_ai_limiter = RateLimiter(per_minute=5, per_day=100, what="관리자 AI", name="admin-ai")
admin_guard = FailureGuard(max_fails=10, window=600)


def chat_quota(request: Request, repo=Depends(get_repo)) -> None:
    """챗봇을 한 번 쓴 것으로 세고, 한도를 넘었으면 429."""
    reason = chat_limiter.hit(client_ip(request), repo)
    if reason:
        raise HTTPException(status_code=429, detail=reason)


def admin_ai_quota(request: Request, repo=Depends(get_repo)) -> None:
    reason = admin_ai_limiter.hit(client_ip(request), repo)
    if reason:
        raise HTTPException(status_code=429, detail=reason.replace("질문이", "요청이"))


def require_admin(request: Request, x_admin_token: str | None = Header(default=None), repo=Depends(get_repo)) -> None:
    """관리자 주소의 문지기. 화면에서 메뉴를 숨기는 것만으로는 막을 수 없으므로 서버가 직접 확인합니다.

    503 = 서버에 암호가 없음(관리자 모드 꺼짐) / 429 = 너무 많이 틀림 / 403 = 암호가 없거나 틀림
    """
    token = settings.admin_token
    if len(token) < ADMIN_TOKEN_MIN:
        raise HTTPException(
            status_code=503,
            detail=f"관리자 모드가 꺼져 있어요. 서버 환경 변수 ADMIN_TOKEN({ADMIN_TOKEN_MIN}자 이상)을 넣어야 켜져요.",
        )
    who = client_ip(request)
    if admin_guard.blocked(who, repo):
        security_log.warning("관리자 잠금 중 요청 ip=%s path=%s", who, request.url.path)
        raise HTTPException(status_code=429, detail="관리자 암호를 여러 번 틀려 잠시 막았어요. 10분 뒤에 다시 시도해 주세요.")
    # compare_digest: 글자를 앞에서부터 비교하다 멈추면 걸린 시간으로 암호를 짐작할 수 있어, 늘 끝까지 비교합니다.
    if x_admin_token and hmac.compare_digest(x_admin_token.encode(), token.encode()):
        return
    admin_guard.fail(who, repo)
    security_log.warning("관리자 암호 실패 ip=%s path=%s", who, request.url.path)
    raise HTTPException(status_code=403, detail="관리자 암호가 맞지 않아요.")
