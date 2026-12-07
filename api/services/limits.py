"""챗봇 사용량 제한: Gemini 무료 한도를 넘지 않도록 아주 간단하게 막습니다.

- 한 사람(IP)당 1분에 PER_MINUTE 번
- 서버 전체로 하루 PER_DAY 번 (도구 왕복까지 치면 Gemini 호출은 이보다 몇 배)

서버 메모리에 세므로 서버가 다시 켜지면 0 부터, 서버리스(Vercel)가 여러 개 뜨면 각자 셉니다.
학습용 서비스라 이 정도로 충분하다고 보고 DB 에 기록하지 않습니다(로그인 · 본인 키도 두지 않음).
"""

import time
from collections import deque

PER_MINUTE = 6
PER_DAY = 200


class RateLimiter:
    def __init__(self, per_minute: int = PER_MINUTE, per_day: int = PER_DAY, clock=time.time, what: str = "챗봇"):
        self.per_minute = per_minute
        self.per_day = per_day
        self.clock = clock
        self.what = what   # 안내 문구에 넣을 이름 (챗봇 · 관리자 AI)
        self.reset()

    def reset(self):
        self._recent: dict[str, deque[float]] = {}
        self._day = ""
        self._today = 0

    def hit(self, who: str) -> str | None:
        """한 번 쓴 것으로 셉니다. 막아야 하면 까닭(화면에 보여 줄 문구), 괜찮으면 None."""
        now = self.clock()
        day = time.strftime("%Y-%m-%d", time.gmtime(now + 9 * 3600))  # 한국 날짜 기준
        if day != self._day:
            self._day, self._today = day, 0
        if self._today >= self.per_day:
            return f"오늘 {self.what} 사용량(무료 한도)을 다 썼어요. 내일 다시 이용해 주세요."
        recent = self._recent.setdefault(who, deque())
        while recent and now - recent[0] >= 60:
            recent.popleft()
        if len(recent) >= self.per_minute:
            return "질문이 너무 빨라요. 1분쯤 뒤에 다시 물어봐 주세요."
        recent.append(now)
        self._today += 1
        return None


class FailureGuard:
    """관리자 암호를 여러 번 틀리면 잠시 막습니다(암호 맞히기 막기). 한 사람(IP)당 window 초 안에 max_fails 번까지.

    맞는 암호여도 막힌 동안은 받지 않습니다 — 그래야 '막혔을 때 맞는지 시험'하는 길이 없습니다.
    """

    def __init__(self, max_fails: int = 10, window: float = 600, clock=time.time):
        self.max_fails = max_fails
        self.window = window
        self.clock = clock
        self.reset()

    def reset(self):
        self._fails: dict[str, deque[float]] = {}

    def _recent(self, who: str) -> deque[float]:
        now = self.clock()
        fails = self._fails.setdefault(who, deque())
        while fails and now - fails[0] >= self.window:
            fails.popleft()
        return fails

    def blocked(self, who: str) -> bool:
        return len(self._recent(who)) >= self.max_fails

    def fail(self, who: str) -> None:
        self._recent(who).append(self.clock())
