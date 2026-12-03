"""배 설계 상담 챗봇 주소: POST /chat (docs/api.md 의 POST /chat).

주소는 받아서 services/chat.py 에 넘기고 돌려주기만 합니다. Gemini 를 부르는 일 · 도구 실행은 거기서.
"""

from fastapi import APIRouter, Depends, HTTPException

from deps import chat_quota, get_llm
from repo import get_repo
from schemas import ChatReply, ChatRequest
from services.chat import answer
from services.gemini import LlmError

router = APIRouter(tags=["챗봇"])


@router.post("/chat", response_model=ChatReply, dependencies=[Depends(chat_quota)])
def chat(req: ChatRequest, repo=Depends(get_repo), llm=Depends(get_llm)):
    try:
        return answer([m.model_dump() for m in req.messages], req.vessel_slug, llm, repo)
    except LlmError as e:
        raise HTTPException(status_code=502, detail=str(e)) from e
