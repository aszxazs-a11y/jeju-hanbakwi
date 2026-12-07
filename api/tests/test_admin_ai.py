"""관리자 AI(POST /admin/ai): AI 는 제안만 하고, 서버가 사람 입력과 같은 규칙으로 걸러 냄. 가짜 Gemini 로 확인합니다."""

import pytest

import main
from config import settings
from deps import admin_ai_limiter, admin_guard, get_admin_llm

TOKEN = "test-admin-token-123"
ADMIN = {"X-Admin-Token": TOKEN}
ARTICLE = "https://news.example.com/articles/77"


class FakeLLM:
    model = "fake-gemini"

    def __init__(self, parts):
        self.parts = parts
        self.calls = []

    def generate(self, contents, system, tools):
        self.calls.append({"contents": contents, "system": system, "tools": tools})
        return {"role": "model", "parts": self.parts}


def call(name, **args):
    return {"functionCall": {"name": name, "args": args}}


@pytest.fixture(autouse=True)
def admin_on(monkeypatch):
    monkeypatch.setattr(settings, "admin_token", TOKEN)
    admin_guard.reset()
    admin_ai_limiter.reset()
    yield
    main.app.dependency_overrides.pop(get_admin_llm, None)


def ask(client, parts, instruction=f"이 기사를 2026 카드로 추가해 줘 {ARTICLE}"):
    llm = FakeLLM(parts)
    main.app.dependency_overrides[get_admin_llm] = lambda: llm
    return client.post("/admin/ai", json={"instruction": instruction}, headers=ADMIN), llm


GOOD_CARD = dict(year="2026", tag="JEJU", title="전기선박 실증", body="제주 바다에서 전기 배를 시험해요.",
                 link_href=ARTICLE, link_kind="news", link_label="예시 신문 · 전기선박 실증 (2026-12-01)")


def test_valid_proposal_is_returned_but_not_saved(client, repo):
    res, llm = ask(client, [{"text": "카드 한 장을 제안해요."}, call("propose_create_now", **GOOD_CARD)])
    assert res.status_code == 200
    body = res.json()
    assert body["summary"] == "카드 한 장을 제안해요." and body["dropped"] == []
    action = body["actions"][0]
    assert action["op"] == "create_now" and action["target_id"] is None
    assert action["data"]["link"] == {"href": ARTICLE, "kind": "news", "label": GOOD_CARD["link_label"]}
    assert len(repo.now) == 6   # 저장하지 않음 — 사람이 '적용' 해야 저장
    # 화면이 그대로 POST 하면 저장됨 (같은 검사를 지남)
    assert client.post("/admin/now", json=action["data"], headers=ADMIN).status_code == 201
    # Gemini 에게 지금 자료(숨긴 것 포함)와 규칙을 함께 줌
    assert "해녀작업지원선" in llm.calls[0]["system"] and "링크 주소를 지어내지 않는다" in llm.calls[0]["system"]


def test_invented_link_is_dropped(client):
    fake = GOOD_CARD | {"link_href": "https://made-up.example.com/news/1"}
    body = ask(client, [call("propose_create_now", **fake)])[0].json()
    assert body["actions"] == [] and "링크 주소" in body["dropped"][0]


def test_known_link_from_current_data_is_allowed(client):
    known = GOOD_CARD | {"link_href": "https://www.twinships.co.kr/", "link_kind": "official"}
    body = ask(client, [call("propose_create_now", **known)], instruction="공식 홈페이지 카드 하나 추가")[0].json()
    assert len(body["actions"]) == 1


def test_rule_breaking_and_unknown_targets_are_dropped(client):
    parts = [
        call("propose_create_now", **(GOOD_CARD | {"title": "가" * 41})),     # 제목이 너무 긺
        call("propose_update_now", id=99, title="없는 카드"),                  # 없는 번호
        call("propose_update_vessel", id=1, assumed_length_m=900),            # 말이 안 되는 치수
        call("propose_delete_everything"),                                    # 없는 도구
        call("propose_update_vessel", id=1, role="해녀를 태우고 작업 바다를 오가는 조용한 전기 배."),
    ]
    body = ask(client, parts)[0].json()
    assert len(body["dropped"]) == 4
    assert [a["op"] for a in body["actions"]] == ["update_vessel"]
    action = body["actions"][0]
    assert action["target_id"] == 1 and set(action["data"]) == {"role"}
    assert action["before"] == {"role": "해녀작업지원선 하는 일"}   # 바뀌기 전 글을 함께 보여 줌


def test_update_now_hide_and_remove_video(client):
    body = ask(client, [call("propose_update_now", id=3, hidden=True, remove_video=True)])[0].json()
    assert body["actions"][0]["data"] == {"hidden": True, "video": None}
    assert body["actions"][0]["before"]["hidden"] is False


def test_no_tool_call_returns_question(client):
    body = ask(client, [{"text": "몇 년 소식인지 알려 주세요."}], instruction="카드 추가해 줘")[0].json()
    assert body["actions"] == [] and body["summary"] == "몇 년 소식인지 알려 주세요."


def test_ai_needs_key_and_valid_instruction(client):
    res = client.post("/admin/ai", json={"instruction": "카드 추가"}, headers=ADMIN)
    assert res.status_code == 503   # 테스트에서는 GEMINI_API_KEY 를 비움
    assert ask(client, [], instruction="   ")[0].status_code == 422
    assert ask(client, [], instruction="가" * 4001)[0].status_code == 422
