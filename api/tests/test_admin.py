"""관리자 모드 (docs/api.md "관리자 주소"). 수업 D6-1 체크리스트를 서버에서 확인합니다."""

import pytest

import main
from config import settings
from deps import admin_ai_limiter, admin_guard, get_admin_llm
from services.chat import run_tool

TOKEN = "test-admin-token-123"   # 테스트 전용 값 (진짜 암호 아님)
ADMIN = {"X-Admin-Token": TOKEN}


@pytest.fixture(autouse=True)
def admin_on(monkeypatch):
    monkeypatch.setattr(settings, "admin_token", TOKEN)
    admin_guard.reset()
    admin_ai_limiter.reset()
    yield
    main.app.dependency_overrides.pop(get_admin_llm, None)


# ---------- 문지기: 메뉴를 숨기는 게 아니라 서버가 막는다 ----------
@pytest.mark.parametrize("path", ["/admin/check", "/admin/vessels", "/admin/now"])
def test_without_or_wrong_token_is_403(client, path):
    assert client.get(path).status_code == 403
    assert client.get(path, headers={"X-Admin-Token": "wrong-token-xxxx"}).status_code == 403
    assert client.get(path, headers=ADMIN).status_code == 200


def test_writes_are_blocked_too(client, repo):
    assert client.patch("/admin/vessels/1", json={"hidden": True}).status_code == 403
    assert client.post("/admin/now", json={}).status_code == 403
    assert client.post("/admin/ai", json={"instruction": "카드 추가"}).status_code == 403
    assert repo.vessels[0]["hidden"] is False   # 아무것도 바뀌지 않음


@pytest.mark.parametrize("token", ["", "short-pass"])
def test_admin_off_when_token_missing_or_short(client, monkeypatch, token):
    monkeypatch.setattr(settings, "admin_token", token)
    res = client.get("/admin/check", headers={"X-Admin-Token": token})
    assert res.status_code == 503 and "ADMIN_TOKEN" in res.json()["detail"]


def test_too_many_wrong_tokens_locks_even_right_one(client):
    for _ in range(10):
        assert client.get("/admin/check", headers={"X-Admin-Token": "guess-guess-guess"}).status_code == 403
    assert client.get("/admin/check", headers=ADMIN).status_code == 429


# ---------- 배: 고치기 · 숨김 ----------
def test_hidden_vessel_leaves_public_list_but_stays_in_admin(client):
    res = client.patch("/admin/vessels/2", json={"hidden": True}, headers=ADMIN)
    assert res.status_code == 200 and res.json()["hidden"] is True
    assert 2 not in [v["id"] for v in client.get("/vessels").json()]
    assert client.get("/vessels/2").status_code == 404
    admin_items = client.get("/admin/vessels", headers=ADMIN).json()["items"]
    assert [v["id"] for v in admin_items] == [1, 2, 3, 4]
    assert client.get("/admin/vessels", params={"hidden": True}, headers=ADMIN).json()["items"][0]["id"] == 2
    # 다시 보이기
    client.patch("/admin/vessels/2", json={"hidden": False}, headers=ADMIN)
    assert 2 in [v["id"] for v in client.get("/vessels").json()]


def test_chatbot_does_not_talk_about_hidden_vessel(client, repo):
    client.patch("/admin/vessels/3", json={"hidden": True}, headers=ADMIN)
    slugs = [v["slug"] for v in run_tool("list_vessels", {}, repo)["vessels"]]
    assert "debris_drone" not in slugs
    assert "error" in run_tool("get_vessel", {"slug": "debris_drone"}, repo)


def test_cannot_hide_last_visible_vessel(client):
    for vessel_id in (1, 2, 3):
        assert client.patch(f"/admin/vessels/{vessel_id}", json={"hidden": True}, headers=ADMIN).status_code == 200
    res = client.patch("/admin/vessels/4", json={"hidden": True}, headers=ADMIN)
    assert res.status_code == 400 and "하나는" in res.json()["detail"]


def test_patch_vessel_only_sent_fields(client, repo):
    before = dict(repo.vessels[0])
    res = client.patch("/admin/vessels/1", json={"name": "  해녀 배  ", "assumed_length_m": 13}, headers=ADMIN).json()
    assert res["name"] == "해녀 배" and res["assumed_length_m"] == 13   # 앞뒤 빈칸은 지움
    assert res["role"] == before["role"] and res["why"] == before["why"]   # 안 보낸 칸은 그대로


@pytest.mark.parametrize("body", [
    {"name": "   "},                       # 빈 이름 (빈칸만)
    {"name": None},                        # 비울 수 없는 칸에 null
    {"name": "가" * 31},                   # 너무 긺
    {"assumed_length_m": 500},             # 말이 안 되는 치수
    {"source_url": "http://example.com"},  # https 아님
    {"slug": "new_slug"},                  # 고칠 수 없는 칸(3D · 도면 코드가 이름표를 가리킴)
])
def test_patch_vessel_rejects_bad_values(client, body):
    assert client.patch("/admin/vessels/1", json=body, headers=ADMIN).status_code == 422


def test_patch_vessel_empty_or_missing(client):
    assert client.patch("/admin/vessels/1", json={}, headers=ADMIN).status_code == 400
    assert client.patch("/admin/vessels/99", json={"name": "없는 배"}, headers=ADMIN).status_code == 404


def test_admin_vessels_search_and_cursor(client):
    assert [v["id"] for v in client.get("/admin/vessels", params={"q": "무인선"}, headers=ADMIN).json()["items"]] == [3]
    assert client.get("/admin/vessels", params={"q": "없는말"}, headers=ADMIN).json() == {
        "items": [], "next_cursor": None, "total": 0}
    first = client.get("/admin/vessels", params={"size": 3}, headers=ADMIN).json()
    assert first["next_cursor"] == 3 and first["total"] == 4
    rest = client.get("/admin/vessels", params={"size": 3, "cursor": 3}, headers=ADMIN).json()
    assert [v["id"] for v in rest["items"]] == [4] and rest["next_cursor"] is None


# ---------- 소식 카드: 추가 · 고치기 · 숨김 ----------
NEW_CARD = {
    "year": "2026", "tag": "NEWS", "title": "새 소식", "body": "새로 알게 된 일이에요.",
    "link": {"href": "https://news.example.com/a/1", "kind": "news", "label": "예시 신문 · 새 소식 (2026-12-07)"},
}


def test_create_card_shows_on_home(client):
    res = client.post("/admin/now", json=NEW_CARD, headers=ADMIN)
    assert res.status_code == 201
    card = res.json()
    assert card["id"] == 7 and card["hidden"] is False and card["video"] is None
    assert client.get("/now").json()["items"][-1]["title"] == "새 소식"


@pytest.mark.parametrize("change", [
    {"title": "  "},
    {"title": "가" * 41},
    {"year": "1999"},
    {"link": {"href": "http://news.example.com", "kind": "news", "label": "x"}},
    {"link": {"href": "https://news.example.com", "kind": "blog", "label": "x"}},
    {"video": {"href": "https://youtu.be/x", "kind": "news", "label": "영상"}},
])
def test_create_card_rejects_bad_values(client, change):
    assert client.post("/admin/now", json=NEW_CARD | change, headers=ADMIN).status_code == 422


def test_create_card_requires_fields(client):
    body = {k: v for k, v in NEW_CARD.items() if k != "title"}
    assert client.post("/admin/now", json=body, headers=ADMIN).status_code == 422


def test_hide_card_and_back(client):
    client.patch("/admin/now/4", json={"hidden": True}, headers=ADMIN)
    assert 4 not in [n["id"] for n in client.get("/now").json()["items"]]
    assert client.get("/admin/now", params={"hidden": True}, headers=ADMIN).json()["items"][0]["id"] == 4
    client.patch("/admin/now/4", json={"hidden": False}, headers=ADMIN)
    assert 4 in [n["id"] for n in client.get("/now").json()["items"]]


def test_patch_card_removes_video_and_keeps_rest(client):
    res = client.patch("/admin/now/3", json={"video": None}, headers=ADMIN).json()
    assert res["video"] is None and res["title"] == "사진을 3D 로"
    assert client.patch("/admin/now/3", json={"title": None}, headers=ADMIN).status_code == 422
    assert client.patch("/admin/now/3", json={}, headers=ADMIN).status_code == 400
    assert client.patch("/admin/now/99", json={"title": "x"}, headers=ADMIN).status_code == 404


def test_admin_now_search_keeps_filter_across_pages(client):
    first = client.get("/admin/now", params={"q": "AI", "size": 1}, headers=ADMIN).json()
    assert first["total"] == 2 and [n["id"] for n in first["items"]] == [3]
    rest = client.get("/admin/now", params={"q": "AI", "size": 1, "cursor": first["next_cursor"]}, headers=ADMIN).json()
    assert [n["id"] for n in rest["items"]] == [5]
    # 검색어 안의 필터 문법 글자는 지워져 오류가 나지 않음
    assert client.get("/admin/now", params={"q": "a,b)(%"}, headers=ADMIN).status_code == 200


# ---------- 변경 기록: 언제 · 어디서 · 무엇을 ----------
def test_changes_are_logged_newest_first(client, repo):
    client.patch("/admin/vessels/1", headers=ADMIN, json={"role": "새 설명", "hidden": False})
    made = client.post("/admin/now", headers=ADMIN, json={
        "year": "2027", "tag": "TEST", "title": "기록 시험 카드", "body": "내용",
        "link": {"href": "https://www.twinships.co.kr/", "kind": "official", "label": "공식"},
    }).json()
    client.patch(f"/admin/now/{made['id']}", headers=ADMIN, json={"hidden": True})

    log = client.get("/admin/log", headers=ADMIN).json()
    assert log["total"] == 3
    assert [(r["action"], r["target"]) for r in log["items"]] == [("update", "now"), ("create", "now"), ("update", "vessel")]
    assert log["items"][0]["summary"] == "기록 시험 카드 — 숨김"
    assert "하는 일" in log["items"][2]["summary"] and "다시 보이기" in log["items"][2]["summary"]
    assert "새 설명" not in log["items"][2]["summary"]   # 긴 글은 통째로 적지 않고 칸 이름만


def test_log_needs_admin_and_pages_by_cursor(client, repo):
    assert client.get("/admin/log").status_code == 403
    for i in range(3):
        client.patch("/admin/vessels/1", headers=ADMIN, json={"role": f"설명 {i}"})
    first = client.get("/admin/log?size=2", headers=ADMIN).json()
    assert len(first["items"]) == 2 and first["next_cursor"] == first["items"][-1]["id"]
    rest = client.get(f"/admin/log?size=2&cursor={first['next_cursor']}", headers=ADMIN).json()
    assert [r["id"] for r in rest["items"]] == [1] and rest["next_cursor"] is None and rest["total"] is None


def test_failed_change_is_not_logged(client, repo):
    assert client.patch("/admin/vessels/999", headers=ADMIN, json={"role": "x"}).status_code == 404
    assert client.get("/admin/log", headers=ADMIN).json()["total"] == 0


def test_save_still_works_when_log_table_is_missing(client, repo):
    repo.log_broken = True   # 005_admin_log.sql 을 아직 안 돌린 DB
    r = client.patch("/admin/vessels/1", headers=ADMIN, json={"role": "기록 없이도 저장"})
    assert r.status_code == 200 and r.json()["role"] == "기록 없이도 저장"
    # 기록 목록은 까닭을 알려 주는 503 (500 으로 터지지 않음)
    log = client.get("/admin/log", headers=ADMIN)
    assert log.status_code == 503 and "005_admin_log.sql" in log.json()["detail"]
