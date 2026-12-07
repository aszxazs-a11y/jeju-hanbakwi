"""Gemini(Google AI Studio) 를 부르는 곳. 새 라이브러리 없이 httpx 로 REST 주소를 부릅니다.

다른 파일은 Gemini 를 직접 부르지 않고 이 클래스의 generate() 만 씁니다.
=> 테스트에서는 같은 모양의 가짜(tests/test_chat.py 의 FakeLLM)로 바꿔 끼웁니다.
"""

import httpx

BASE = "https://generativelanguage.googleapis.com/v1beta/models"


class LlmError(Exception):
    """Gemini 가 답하지 못함(시간 초과 · 사용량 초과 · 키 오류 등). 주소는 502 로 돌려줍니다."""


class GeminiClient:
    def __init__(self, api_key: str, model: str, timeout: float = 25.0, max_tokens: int = 1024):
        self.api_key = api_key
        self.model = model
        self.timeout = timeout
        self.max_tokens = max_tokens   # 답 길이 상한 (챗봇은 짧게, 관리자 AI 는 제안이 여러 개라 길게)

    def generate(self, contents: list[dict], system: str, tools: list[dict]) -> dict:
        """대화(contents)를 보내고 Gemini 가 만든 한 차례의 답(content: role + parts)을 돌려줍니다.

        parts 에는 글(text) 또는 도구 부르기(functionCall)가 들어 있습니다.
        """
        body = {
            "systemInstruction": {"parts": [{"text": system}]},
            "contents": contents,
            "tools": [{"functionDeclarations": tools}],
            # 사실을 지어내지 않도록 낮은 온도, 답은 짧게
            "generationConfig": {"temperature": 0.3, "maxOutputTokens": self.max_tokens},
        }
        try:
            # 키는 주소(쿼리)가 아니라 머리글에 넣습니다(서버 기록에 주소가 남아도 키는 안 남게).
            r = httpx.post(
                f"{BASE}/{self.model}:generateContent",
                json=body,
                headers={"x-goog-api-key": self.api_key},
                timeout=self.timeout,
            )
        except httpx.HTTPError as e:
            raise LlmError(f"Gemini 에 연결하지 못했어요({type(e).__name__}).") from e
        if r.status_code == 429:
            raise LlmError("Gemini 사용량 한도를 넘었어요. 잠시 후 다시 시도해 주세요.")
        if r.status_code != 200:
            raise LlmError(f"Gemini 가 오류로 답했어요(HTTP {r.status_code}).")
        candidates = r.json().get("candidates") or []
        if not candidates or "content" not in candidates[0]:
            raise LlmError("Gemini 가 빈 답을 보냈어요(안전 필터 등).")
        return candidates[0]["content"]
