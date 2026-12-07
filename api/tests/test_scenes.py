"""내 주제 주소(특수선 · 장면). docs/api.md 아래쪽 약속을 지키는지 확인합니다."""


def test_vessels_list_and_detail(client):
    vessels = client.get("/vessels").json()
    assert [v["slug"] for v in vessels] == ["haenyeo_support", "floating_shelter", "debris_drone", "wind_ctv"]
    assert client.get("/vessels/3").json()["name"] == "부유물 수거 무인선"
    assert client.get("/vessels/99").status_code == 404


def test_scenes_default_page(client):
    body = client.get("/scenes").json()
    assert body["next_cursor"] is None   # 6개 < 20 이라 한 번에 끝
    assert body["total"] == 6 and len(body["items"]) == 6
    assert set(body["items"][0]) == {
        "id", "vessel_id", "title", "port_name", "address", "area", "lat", "lng", "port_lat", "port_lng",
        "one_liner", "image_url", "image_credit", "image_source_url", "data_source",
    }


def test_scenes_filter_by_vessel(client):
    body = client.get("/scenes", params={"vessel": "debris_drone"}).json()
    assert [s["id"] for s in body["items"]] == [4, 5]
    assert body["total"] == 2
    # 없는 배 이름표면 빈 목록 (오류 아님)
    assert client.get("/scenes", params={"vessel": "nope"}).json()["items"] == []


def test_scenes_cursor_and_bad_query(client):
    first = client.get("/scenes", params={"size": 4}).json()
    assert [s["id"] for s in first["items"]] == [1, 2, 3, 4] and first["next_cursor"] == 4
    rest = client.get("/scenes", params={"size": 4, "cursor": first["next_cursor"]}).json()
    assert [s["id"] for s in rest["items"]] == [5, 6]
    assert rest["next_cursor"] is None and rest["total"] is None   # total 은 첫 묶음에서만
    # 이어지는 요청에도 배 필터가 붙어야 그 배의 장면만 이어서 옴
    one = client.get("/scenes", params={"vessel": "haenyeo_support", "size": 1}).json()
    two = client.get("/scenes", params={"vessel": "haenyeo_support", "size": 1, "cursor": one["next_cursor"]}).json()
    assert [s["id"] for s in one["items"] + two["items"]] == [1, 2] and two["next_cursor"] is None
    assert client.get("/scenes", params={"size": 51}).status_code == 422
    assert client.get("/scenes", params={"size": 0}).status_code == 422
    assert client.get("/scenes", params={"cursor": -1}).status_code == 422


def test_scene_detail_has_vessel_and_404(client):
    scene = client.get("/scenes/6").json()
    assert scene["title"] == "두모 앞바다"
    assert scene["vessel"]["slug"] == "wind_ctv"
    missing = client.get("/scenes/9999")
    assert missing.status_code == 404
    assert "detail" in missing.json()
