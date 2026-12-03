"""주소(라우터)들이 함께 쓰는 "주입할 것"들. (의존성 주입)

FastAPI 의 Depends(...) 에 넣는 함수입니다. 주소는 "무엇이 필요한지"만 적고,
실제로 무엇을 줄지는 여기서 정합니다. 그래서 테스트에서는 가짜로 바꿔 끼울 수 있습니다.

  DB      → repo.get_repo
  Gemini  → get_llm (아래)
  챗봇 사용량 제한 → chat_quota (아래)

앞으로 주소들이 함께 쓸 것이 생기면 여기에 함수를 더합니다.
"""

from fastapi import HTTPException, Request

from config import settings
from services.gemini import GeminiClient
from services.limits import RateLimiter


def get_llm() -> GeminiClient:
    """챗봇이 쓸 Gemini. 키가 없으면 503(서버 설정 문제) — 화면은 '지금은 챗봇을 쓸 수 없어요' 를 보여 줍니다."""
    if not settings.gemini_api_key:
        raise HTTPException(status_code=503, detail="서버에 GEMINI_API_KEY 가 없어 챗봇을 쓸 수 없어요.")
    return GeminiClient(settings.gemini_api_key, settings.gemini_model)


# 서버가 켜져 있는 동안 함께 쓰는 하나의 셈판
chat_limiter = RateLimiter()


def chat_quota(request: Request) -> None:
    """챗봇을 한 번 쓴 것으로 세고, 한도를 넘었으면 429. (Vercel 뒤에서는 X-Forwarded-For 의 첫 주소가 사용자)"""
    forwarded = request.headers.get("x-forwarded-for", "")
    who = forwarded.split(",")[0].strip() or (request.client.host if request.client else "unknown")
    reason = chat_limiter.hit(who)
    if reason:
        raise HTTPException(status_code=429, detail=reason)

