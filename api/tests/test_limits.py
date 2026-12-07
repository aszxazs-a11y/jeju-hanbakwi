"""사용량 셈을 DB 에(12-07). 서버 조각이 여러 개여도 같은 숫자를 보는지, DB 가 안 될 때 멈추지 않는지 확인합니다."""

import pytest

import main
from config import settings
from deps import admin_guard, chat_limiter, get_llm
from services.limits import RETRY_AFTER, FailureGuard, RateLimiter, fingerprint
from tests.fakes import FakeRepo


@pytest.fixture
def store():
    repo = FakeRepo()
    repo.rate_shared = True   # 006_rate_counts.sql 을 실행한 DB
    return repo


def test_two_servers_share_one_count(store):
    """서버 조각 둘(셈판 둘)이 같은 DB 를 보면 합쳐서 셉니다. 메모리에만 세면 각자 2번씩 = 4번이 통과했을 것."""
    now = [1_000_000.0]
    a = RateLimiter(per_minute=2, per_day=100, clock=lambda: now[0])
    b = RateLimiter(per_minute=2, per_day=100, clock=lambda: now[0])
    assert a.hit("1.1.1.1", store) is None and b.hit("1.1.1.1", store) is None
    assert "빨라요" in a.hit("1.1.1.1", store) and "빨라요" in b.hit("1.1.1.1", store)
    assert a.hit("2.2.2.2", store) is None          # 다른 사람은 따로
    now[0] += 60
    assert b.hit("1.1.1.1", store) is None          # 다음 분 칸에서는 다시


def test_daily_cap_is_shared_and_resets_next_day(store):
    now = [1_000_000.0]
    lim = RateLimiter(per_minute=100, per_day=3, clock=lambda: now[0])
    assert [lim.hit(f"ip{i}", store) for i in range(3)] == [None] * 3
    assert "무료 한도" in lim.hit("ip9", store)       # 서로 다른 사람이어도 하루 전체 한도
    now[0] += 24 * 3600
    assert lim.hit("ip9", store) is None


def test_db_keeps_fingerprint_not_ip(store):
    RateLimiter().hit("203.0.113.7", store)
    FailureGuard().fail("203.0.113.7", store)
    keys = [key for key, _ in store.rates]
    assert all("203.0.113.7" not in key for key in keys)
    assert f"chat:ip:{fingerprint('203.0.113.7')}" in keys and "chat:day" in keys
    assert f"admin-fail:{fingerprint('203.0.113.7')}" in keys


def test_falls_back_to_memory_when_table_is_missing(caplog):
    """006 을 아직 안 돌린 DB: 멈추지 않고 메모리로 세며, 한동안은 DB 에 다시 묻지 않습니다."""
    repo = FakeRepo()                                # rate_shared = False → bump_rate 가 오류
    now = [1_000_000.0]
    lim = RateLimiter(per_minute=2, per_day=100, clock=lambda: now[0])
    with caplog.at_level("WARNING", logger="limits"):
        assert lim.hit("a", repo) is None and lim.hit("a", repo) is None
        assert "빨라요" in lim.hit("a", repo)          # 메모리 셈이 그대로 막음
    assert caplog.text.count("006_rate_counts.sql") == 1   # 요청마다 경고하지 않음

    repo.rate_shared = True                          # 표를 만들었어도
    lim.hit("b", repo)
    assert "bump_rate" not in repo.calls             # 쉬는 동안은 메모리
    now[0] += RETRY_AFTER + 1
    lim.hit("b", repo)
    assert "bump_rate" in repo.calls                 # 시간이 지나면 다시 DB 로


def test_guard_blocks_across_servers(store):
    now = [1_000_200.0]
    a = FailureGuard(max_fails=3, window=600, clock=lambda: now[0])
    b = FailureGuard(max_fails=3, window=600, clock=lambda: now[0])
    for guard in (a, b, a):
        guard.fail("9.9.9.9", store)
    assert a.blocked("9.9.9.9", store) and b.blocked("9.9.9.9", store)
    assert not b.blocked("8.8.8.8", store)
    now[0] += 600
    assert not a.blocked("9.9.9.9", store)           # 다음 칸에서는 풀림


def test_chat_quota_survives_a_server_restart(client, repo):
    """서버가 새로 켜져(메모리 셈이 0 이 되어도) DB 의 숫자로 막습니다."""
    from tests.test_chat import FakeLLM, text

    repo.rate_shared = True
    main.app.dependency_overrides[get_llm] = lambda: FakeLLM([text("답")] * 10)
    codes = []
    for _ in range(7):
        chat_limiter.reset()                         # 요청마다 새 서버 조각이 받은 것처럼
        codes.append(client.post("/chat", json={"messages": [{"role": "user", "text": "질문"}]}).status_code)
    assert codes == [200] * 6 + [429]


def test_admin_lock_survives_a_server_restart(client, repo, monkeypatch):
    repo.rate_shared = True
    monkeypatch.setattr(settings, "admin_token", "test-admin-token-123")
    codes = []
    for _ in range(11):
        admin_guard.reset()
        codes.append(client.get("/admin/check", headers={"X-Admin-Token": "wrong"}).status_code)
    assert codes == [403] * 10 + [429]
    admin_guard.reset()
    # 막힌 동안은 맞는 암호도 받지 않음
    assert client.get("/admin/check", headers={"X-Admin-Token": "test-admin-token-123"}).status_code == 429
