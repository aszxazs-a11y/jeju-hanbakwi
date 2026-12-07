"""DB(Supabase)에 묻고 답을 받아 오는 곳. (저장소 패턴)

서버의 다른 파일은 DB 를 직접 만지지 않고 여기 있는 함수만 부릅니다.
=> DB 가 바뀌어도 이 파일만 고치면 되고, 테스트에서는 가짜(tests/fakes.py)로 바꿔 끼울 수 있습니다.

다른 파일이 기대하는 함수는 아래가 전부입니다. 가짜 DB(tests/fakes.py)도 이 이름과 모양만 맞추면 됩니다.
  list_spots(page, size) → (목록, 전체 개수)            (수업 샘플: 관광지)
  get_spot(spot_id) → 한 곳 또는 None
  list_vessels(include_hidden) → 특수선 목록           (숨긴 배는 include_hidden=True 일 때만)
  get_vessel(vessel_id, include_hidden) → 하나 또는 None
  page_vessels(q, hidden, after, limit) / count_vessels(q, hidden)   관리자 목록 (커서)
  update_vessel(vessel_id, changes) → 고친 줄 또는 None
  page_scenes(vessel_slug, after, limit) / count_scenes(vessel_slug)
  get_scene(scene_id) → 장면 하나(+ "vessel") 또는 None
  page_now(q, hidden, year, after, limit) / count_now(q, hidden, year)  소식 카드 (커서)
  get_now(item_id) / insert_now(row) / update_now(item_id, changes)

page_* 는 "번호(id)가 after 보다 큰 줄을 번호 순으로 limit 개" 돌려줍니다. 끝인지 · 다음 커서는 services/paging.py 가 셉니다.
hidden: None = 모두, True = 숨긴 것만, False = 보이는 것만.
"""

from datetime import datetime, timezone
from functools import lru_cache

from supabase import Client, create_client

from config import settings


@lru_cache
def get_client() -> Client:
    """Supabase 연결은 한 번만 만들어 계속 씁니다."""
    if not settings.supabase_url or not settings.supabase_service_role_key:
        raise RuntimeError("api/.env 에 SUPABASE_URL 과 SUPABASE_SERVICE_ROLE_KEY 를 넣어 주세요.")
    return create_client(settings.supabase_url, settings.supabase_service_role_key)


class SupabaseRepo:
    def __init__(self, client: Client):
        self.db = client

    # ---------- 관광지 ----------
    def list_spots(self, page=1, size=20):
        """관광지를 id 순서로 쪽을 나눠 돌려줍니다. → (목록, 전체 개수)"""
        query = self.db.table("spots").select("*", count="exact")
        start = (page - 1) * size
        result = query.order("id").range(start, start + size - 1).execute()
        return result.data, result.count or 0

    def get_spot(self, spot_id: int):
        result = self.db.table("spots").select("*").eq("id", spot_id).limit(1).execute()
        return result.data[0] if result.data else None

    # ---------- 내 주제: 특수선 · 장면 ----------
    def list_vessels(self, include_hidden: bool = False):
        query = self.db.table("vessels").select("*")
        if not include_hidden:
            query = query.eq("hidden", False)
        return query.order("id").execute().data

    def get_vessel(self, vessel_id: int, include_hidden: bool = False):
        query = self.db.table("vessels").select("*").eq("id", vessel_id)
        if not include_hidden:
            query = query.eq("hidden", False)
        result = query.limit(1).execute()
        return result.data[0] if result.data else None

    def page_vessels(self, q: str = "", hidden: bool | None = None, after: int | None = None, limit: int = 21):
        query = _filtered(self.db.table("vessels").select("*"), q, VESSEL_SEARCH, hidden)
        return _after(query, after).order("id").limit(limit).execute().data

    def count_vessels(self, q: str = "", hidden: bool | None = None) -> int:
        query = _filtered(self.db.table("vessels").select("id", count="exact"), q, VESSEL_SEARCH, hidden)
        return query.limit(1).execute().count or 0

    def update_vessel(self, vessel_id: int, changes: dict):
        result = self.db.table("vessels").update({**changes, "updated_at": _now()}).eq("id", vessel_id).execute()
        return result.data[0] if result.data else None

    def _vessel_id(self, slug: str):
        """배 이름표(slug) → 번호. 없는 slug 면 None."""
        found = self.db.table("vessels").select("id").eq("slug", slug).limit(1).execute().data
        return found[0]["id"] if found else None

    def page_scenes(self, vessel_slug: str | None = None, after: int | None = None, limit: int = 21):
        """장면을 번호 순으로. vessel_slug 를 주면 그 배의 장면만(없는 slug 면 빈 목록)."""
        query = self.db.table("scenes").select("*")
        if vessel_slug:
            vessel_id = self._vessel_id(vessel_slug)
            if vessel_id is None:
                return []
            query = query.eq("vessel_id", vessel_id)
        return _after(query, after).order("id").limit(limit).execute().data

    def count_scenes(self, vessel_slug: str | None = None) -> int:
        query = self.db.table("scenes").select("id", count="exact")
        if vessel_slug:
            vessel_id = self._vessel_id(vessel_slug)
            if vessel_id is None:
                return 0
            query = query.eq("vessel_id", vessel_id)
        return query.limit(1).execute().count or 0

    def get_scene(self, scene_id: int):
        """장면 하나와 그 배를 함께 돌려줍니다. (scenes.vessel_id → vessels 를 한 번에 붙여 읽기)"""
        result = self.db.table("scenes").select("*, vessel:vessels(*)").eq("id", scene_id).limit(1).execute()
        return result.data[0] if result.data else None

    # ---------- 트윈쉽스 소식 카드 (관리자가 고침) ----------
    def page_now(self, q: str = "", hidden: bool | None = None, year: str | None = None,
                 after: int | None = None, limit: int = 21):
        query = _filtered(self.db.table("now_items").select("*"), q, NOW_SEARCH, hidden)
        if year:
            query = query.eq("year", year)
        return _after(query, after).order("id").limit(limit).execute().data

    def count_now(self, q: str = "", hidden: bool | None = None, year: str | None = None) -> int:
        query = _filtered(self.db.table("now_items").select("id", count="exact"), q, NOW_SEARCH, hidden)
        if year:
            query = query.eq("year", year)
        return query.limit(1).execute().count or 0

    def get_now(self, item_id: int):
        result = self.db.table("now_items").select("*").eq("id", item_id).limit(1).execute()
        return result.data[0] if result.data else None

    def insert_now(self, row: dict):
        return self.db.table("now_items").insert(row).execute().data[0]

    def update_now(self, item_id: int, changes: dict):
        result = self.db.table("now_items").update({**changes, "updated_at": _now()}).eq("id", item_id).execute()
        return result.data[0] if result.data else None

    # ---------- 관리자 변경 기록 (언제 · 어디서 · 무엇을) ----------
    def insert_admin_log(self, row: dict):
        return self.db.table("admin_log").insert(row).execute().data[0]

    def page_admin_log(self, before: int | None = None, limit: int = 21):
        """최근 것부터. before = 앞 묶음의 마지막 번호(그보다 작은 번호를 이어서)"""
        query = self.db.table("admin_log").select("*")
        if before is not None:
            query = query.lt("id", before)
        return query.order("id", desc=True).limit(limit).execute().data

    def count_admin_log(self) -> int:
        return self.db.table("admin_log").select("id", count="exact").limit(1).execute().count or 0

    # ---------- 사용량 셈 (챗봇 한도 · 관리자 암호 잠금) ----------
    def bump_rate(self, key: str, bucket: str) -> int:
        """그 칸의 숫자를 1 올리고 올린 뒤의 값을 돌려줍니다. (DB 함수 bump_rate 가 한 번에 처리 — 두 서버가 동시에 불러도 숫자가 새지 않음)"""
        return int(self.db.rpc("bump_rate", {"p_key": key, "p_bucket": bucket}).execute().data)

    def read_rate(self, key: str, bucket: str) -> int:
        rows = self.db.table("rate_counts").select("count").eq("key", key).eq("bucket", bucket).limit(1).execute().data
        return rows[0]["count"] if rows else 0


# 검색어를 찾아볼 칸
VESSEL_SEARCH = ("name", "role", "why")
NOW_SEARCH = ("tag", "title", "body")


def _filtered(query, q: str, columns: tuple[str, ...], hidden: bool | None):
    """검색어(여러 칸 중 하나에 들어 있으면) · 숨김 조건을 붙입니다. q 는 services/paging.clean_query 를 거친 값."""
    if q:
        query = query.or_(",".join(f"{c}.ilike.%{q}%" for c in columns))
    if hidden is not None:
        query = query.eq("hidden", hidden)
    return query


def _after(query, after: int | None):
    return query if after is None else query.gt("id", after)


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def get_repo() -> SupabaseRepo:
    return SupabaseRepo(get_client())
