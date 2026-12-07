"""사용량 제한: Gemini 무료 한도를 넘지 않도록, 그리고 관리자 암호를 마구 맞혀 보지 못하도록 막습니다.

- 챗봇: 한 사람(IP)당 1분에 PER_MINUTE 번, 서버 전체로 하루 PER_DAY 번 (도구 왕복까지 치면 Gemini 호출은 이보다 몇 배)
- 관리자 암호: 한 사람(IP)당 10분에 10번 틀리면 잠시 막음

어디에 세나 (12-07 에 바꿈)
- DB(rate_counts 표, 006_rate_counts.sql): 서버리스(Vercel)는 서버 조각이 여러 개 뜨고 자주 새로 켜집니다.
  메모리에만 세면 조각마다 따로 세어 한도가 느슨해지므로, 모두가 같은 숫자를 보도록 DB 에 셉니다.
- 서버 메모리: DB 에 세지 못할 때(표를 아직 안 만들었거나 DB 가 잠깐 안 될 때)의 대비책. 챗봇을 멈추는 것보다 느슨하게라도 세는 쪽을 골랐습니다.

DB 에는 IP 를 그대로 적지 않고 지문(해시)으로 적습니다. 지난 칸은 DB 함수가 이틀 뒤 지웁니다.
"""

import hashlib
import logging
import time
from collections import deque

PER_MINUTE = 6
PER_DAY = 200
RETRY_AFTER = 300   # DB 에 세다 실패하면 이 시간(초) 동안은 메모리로만 셉니다(표가 없는 DB 에 요청마다 물어보지 않게)

log = logging.getLogger("limits")


def fingerprint(who: str) -> str:
    """IP 의 지문. DB 에는 이 값만 적습니다(같은 사람인지는 알 수 있지만 IP 로 되돌릴 수는 없게)."""
    return hashlib.sha256(who.encode()).hexdigest()[:16]


def minute_bucket(now: float) -> str:
    return time.strftime("%Y-%m-%dT%H:%M", time.gmtime(now))


def day_bucket(now: float) -> str:
    return time.strftime("%Y-%m-%d", time.gmtime(now + 9 * 3600))  # 한국 날짜 기준


class _Shared:
    """DB 에 세기를 시도하고, 안 되면 잠시 메모리로 돌아가는 공통 부분.

    store 는 repo 처럼 bump_rate(key, bucket) -> int · read_rate(key, bucket) -> int 를 가진 것.
    """

    def _reset_shared(self):
        self._shared_off_until = 0.0

    def _shared(self, store, work):
        """work() 를 DB 로 해 보고 결과를 (True, 값) 으로. DB 를 쓸 수 없으면 (False, None) → 부른 쪽이 메모리로 셉니다."""
        if store is None or self.clock() < self._shared_off_until:
            return False, None
        try:
            return True, work()
        except Exception as error:   # 표가 없음 · DB 연결 실패 등. 무엇이든 서비스를 멈추지 않습니다
            self._shared_off_until = self.clock() + RETRY_AFTER
            log.warning("사용량을 DB 에 세지 못해 서버 메모리로 셉니다(006_rate_counts.sql 실행 여부 확인): %s", type(error).__name__)
            return False, None


class RateLimiter(_Shared):
    def __init__(self, per_minute: int = PER_MINUTE, per_day: int = PER_DAY, clock=time.time, what: str = "챗봇", name: str = "chat"):
        self.per_minute = per_minute
        self.per_day = per_day
        self.clock = clock
        self.what = what   # 안내 문구에 넣을 이름 (챗봇 · 관리자 AI)
        self.name = name   # DB 에 적는 셈판 이름 (chat · admin-ai)
        self.reset()

    def reset(self):
        self._recent: dict[str, deque[float]] = {}
        self._day = ""
        self._today = 0
        self._reset_shared()

    def _too_fast(self) -> str:
        return "질문이 너무 빨라요. 1분쯤 뒤에 다시 물어봐 주세요."

    def _day_used_up(self) -> str:
        return f"오늘 {self.what} 사용량(무료 한도)을 다 썼어요. 내일 다시 이용해 주세요."

    def hit(self, who: str, store=None) -> str | None:
        """한 번 쓴 것으로 셉니다. 막아야 하면 까닭(화면에 보여 줄 문구), 괜찮으면 None."""
        shared, reason = self._shared(store, lambda: self._hit_shared(who, store))
        return reason if shared else self._hit_memory(who)

    def _hit_shared(self, who: str, store) -> str | None:
        """DB 에 셉니다. 분 칸은 시계의 분(…:31, …:32)으로 끊습니다(메모리처럼 '최근 60초'는 아니지만 여러 서버가 같은 칸을 봄)."""
        now = self.clock()
        if store.bump_rate(f"{self.name}:ip:{fingerprint(who)}", minute_bucket(now)) > self.per_minute:
            return self._too_fast()
        if store.bump_rate(f"{self.name}:day", day_bucket(now)) > self.per_day:
            return self._day_used_up()
        return None

    def _hit_memory(self, who: str) -> str | None:
        now = self.clock()
        day = day_bucket(now)
        if day != self._day:
            self._day, self._today = day, 0
        if self._today >= self.per_day:
            return self._day_used_up()
        recent = self._recent.setdefault(who, deque())
        while recent and now - recent[0] >= 60:
            recent.popleft()
        if len(recent) >= self.per_minute:
            return self._too_fast()
        recent.append(now)
        self._today += 1
        return None


class FailureGuard(_Shared):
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
        self._reset_shared()

    def _recent(self, who: str) -> deque[float]:
        now = self.clock()
        fails = self._fails.setdefault(who, deque())
        while fails and now - fails[0] >= self.window:
            fails.popleft()
        return fails

    def _key(self, who: str) -> tuple[str, str]:
        """DB 의 (셈판 이름, 시간 칸). 칸은 window 초마다 바뀝니다."""
        return f"admin-fail:{fingerprint(who)}", f"w{int(self.clock() // self.window)}"

    def blocked(self, who: str, store=None) -> bool:
        shared, count = self._shared(store, lambda: store.read_rate(*self._key(who)))
        return (count if shared else len(self._recent(who))) >= self.max_fails

    def fail(self, who: str, store=None) -> None:
        shared, _ = self._shared(store, lambda: store.bump_rate(*self._key(who)))
        if not shared:
            self._recent(who).append(self.clock())
