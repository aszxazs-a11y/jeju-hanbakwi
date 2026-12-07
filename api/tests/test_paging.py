"""커서 페이징 계산(services/paging.py)과 공개 소식 주소 GET /now."""

from services.paging import clean_query, cut


def rows(*ids):
    return [{"id": i} for i in ids]


def test_cut_has_more_and_end():
    assert cut(rows(1, 2, 3), 2) == (rows(1, 2), 2)      # 하나 더 왔으면 다음이 있음
    assert cut(rows(1, 2), 2) == (rows(1, 2), None)      # 딱 맞으면 끝
    assert cut([], 20) == ([], None)


def test_clean_query_removes_filter_syntax():
    # 쉼표 · 괄호 · % 는 DB 필터 문법이라 빼야 조건이 바뀌지 않음
    assert clean_query("해녀,role.eq.x)") == "해녀 role eq x"
    assert clean_query("  AI   R&D  ") == "AI R D"
    assert clean_query("제주 · 특구") == "제주 · 특구"
    assert clean_query(None) == ""
    assert len(clean_query("가" * 100)) == 40


def test_now_public_list_groups_and_hides(client, repo):
    body = client.get("/now").json()
    assert [n["id"] for n in body["items"]] == [1, 2, 3, 4, 5, 6]
    assert body["total"] == 6 and body["next_cursor"] is None
    first = body["items"][2]
    assert set(first) == {"id", "year", "tag", "title", "body", "link", "video"}   # hidden 같은 관리자 칸은 안 보임
    assert first["link"]["kind"] == "official" and first["video"]["kind"] == "video"
    assert body["items"][0]["video"] is None
    repo.now[1]["hidden"] = True
    assert [n["id"] for n in client.get("/now").json()["items"]] == [1, 3, 4, 5, 6]


def test_now_cursor_walk_has_no_gap_or_repeat(client):
    seen, cursor, total = [], None, None
    for _ in range(10):
        params = {"size": 4} | ({"cursor": cursor} if cursor is not None else {})
        body = client.get("/now", params=params).json()
        total = body["total"] if total is None else total
        seen += [n["id"] for n in body["items"]]
        cursor = body["next_cursor"]
        if cursor is None:
            break
    assert seen == [1, 2, 3, 4, 5, 6] and total == 6


def test_now_year_filter_and_limits(client):
    assert [n["id"] for n in client.get("/now", params={"year": "2026"}).json()["items"]] == [4, 5, 6]
    assert client.get("/now", params={"year": "1999"}).status_code == 422
    assert client.get("/now", params={"size": 51}).status_code == 422
