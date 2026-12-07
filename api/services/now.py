"""트윈쉽스 소식 카드: DB 한 줄(납작한 칸) ↔ 화면에 주는 모양(link · video 묶음)을 바꿉니다.

DB 는 link_href · link_kind · link_label 처럼 칸을 나눠 두고(검사 · 검색이 쉬움),
화면에는 { "link": { "href", "kind", "label" } } 로 묶어 줍니다(웹 twinships.ts 의 NowItem 과 같은 모양).
"""


def to_api(row: dict, admin: bool = False) -> dict:
    item = {
        "id": row["id"],
        "year": row["year"],
        "tag": row["tag"],
        "title": row["title"],
        "body": row["body"],
        "link": {"href": row["link_href"], "kind": row["link_kind"], "label": row["link_label"]},
        "video": (
            {"href": row["video_href"], "kind": "video", "label": row.get("video_label") or "트윈쉽스 유튜브"}
            if row.get("video_href") else None
        ),
    }
    if admin:
        item["hidden"] = bool(row.get("hidden"))
        item["updated_at"] = row.get("updated_at")
    return item


def to_row(data: dict) -> dict:
    """NowCreate · NowPatch 에서 보낸 칸만 DB 칸으로 바꿉니다. (video 가 None 이면 영상 칸을 비움)"""
    row = {k: data[k] for k in ("year", "tag", "title", "body", "hidden") if k in data}
    if "link" in data:
        link = data["link"]
        row.update(link_href=link["href"], link_kind=link["kind"], link_label=link["label"])
    if "video" in data:
        video = data["video"]
        row.update(video_href=video["href"] if video else None, video_label=video["label"] if video else None)
    return row
