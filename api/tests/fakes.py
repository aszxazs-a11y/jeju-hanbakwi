"""테스트용 가짜 DB. repo.SupabaseRepo 와 같은 함수를 메모리 안에서 흉내 냅니다."""


def make_spot(spot_id: int, title: str, category: str, area: str, theme_tags: list[str], indoor: bool) -> dict:
    """필드는 schemas.Spot 과 같습니다."""
    return {
        "id": spot_id,
        "title": title,
        "category": category,
        "area": area,
        "address": f"제주특별자치도 {title}",
        "lat": 33.4,
        "lng": 126.5,
        "image_url": None,
        "image_credit": None,
        "image_source_url": None,
        "overview": f"{title} 소개 글입니다.",
        "one_liner": f"{title} 한 줄 소개입니다.",
        "theme_tags": theme_tags,
        "indoor": indoor,
    }


# 테스트 안에 직접 적은 관광지 12건
SPOTS = [
    make_spot(1, "성산일출봉", "관광지", "동부", ["바다", "오름", "사진"], False),
    make_spot(2, "만장굴", "관광지", "동부", [], True),
    make_spot(3, "협재해수욕장", "관광지", "서부", ["바다", "아이와"], False),
    make_spot(4, "천지연폭포", "관광지", "서귀포시", ["숲", "폭포"], False),
    make_spot(5, "오설록 티뮤지엄", "문화시설", "서부", ["박물관", "카페"], True),
    make_spot(6, "아쿠아플라넷 제주", "문화시설", "동부", ["아이와"], True),
    make_spot(7, "국립제주박물관", "문화시설", "제주시", ["박물관", "체험", "역사", "아이와"], True),
    make_spot(8, "사려니숲길", "관광지", "동부", ["숲"], False),
    make_spot(9, "새별오름", "관광지", "서부", ["오름"], False),
    make_spot(10, "카멜리아힐", "관광지", "서부", ["사진"], False),
    make_spot(11, "동문재래시장", "쇼핑", "제주시", ["시장"], False),
    make_spot(12, "흑돼지거리", "음식점", "제주시", [], False),
]


def make_vessel(vessel_id: int, slug: str, name: str) -> dict:
    """필드는 schemas.Vessel 과 같습니다."""
    return {
        "id": vessel_id, "slug": slug, "name": name,
        "role": f"{name} 하는 일", "why": f"{name} 이 필요한 까닭",
        "assumed_length_m": 10, "assumed_beam_m": 4,
        "image_url": f"/images/vessels/{slug}.svg", "image_credit": "직접 그린 개념 그림",
        "source_url": "https://www.twinships.co.kr/", "model_url": None,
        "hidden": False, "updated_at": None,
    }


def make_scene(scene_id: int, vessel_id: int, port: str, area: str) -> dict:
    """필드는 schemas.Scene 과 같습니다."""
    return {
        "id": scene_id, "vessel_id": vessel_id,
        "title": f"{port} 앞바다", "port_name": f"{port}항",
        "address": f"제주특별자치도 {port}", "area": area,
        "lat": 33.5, "lng": 126.8, "port_lat": 33.49, "port_lng": 126.8,
        "one_liner": f"{port} 장면", "image_url": None, "image_credit": None,
        "image_source_url": None, "data_source": "해양수산부_공동활용체계_어촌정주어항",
    }


VESSELS = [
    make_vessel(1, "haenyeo_support", "해녀작업지원선"),
    make_vessel(2, "floating_shelter", "해상 부유 쉼터"),
    make_vessel(3, "debris_drone", "부유물 수거 무인선"),
    make_vessel(4, "wind_ctv", "해상풍력 인력이송선"),
]

SCENES = [
    make_scene(1, 1, "하도", "동부"),
    make_scene(2, 1, "온평", "동부"),
    make_scene(3, 2, "평대", "동부"),
    make_scene(4, 3, "이호", "제주시"),
    make_scene(5, 3, "협재", "서부"),
    make_scene(6, 4, "두모", "서부"),
]


def make_now(item_id: int, year: str, tag: str, title: str, video: bool = False) -> dict:
    """DB now_items 한 줄 모양(납작한 칸)."""
    return {
        "id": item_id, "year": year, "tag": tag, "title": title, "body": f"{title} 설명이에요.",
        "link_href": f"https://www.twinships.co.kr/#n{item_id}", "link_kind": "official", "link_label": "공식 홈페이지",
        "video_href": "https://www.youtube.com/watch?v=abc" if video else None,
        "video_label": "트윈쉽스 유튜브" if video else None,
        "hidden": False, "created_at": None, "updated_at": None,
    }


NOW = [
    make_now(1, "2025", "PORTFOLIO", "특수목적 선박으로 확장"),
    make_now(2, "2025", "CONTRACT", "선박 안전 기술 계약"),
    make_now(3, "2025", "AI R&D", "사진을 3D 로", video=True),
    make_now(4, "2026", "SPECIAL VESSEL", "특수선 수주"),
    make_now(5, "2026", "AI & SAFETY", "AI 도면 · 안전 점검"),
    make_now(6, "2026", "JEJU", "제주 전기선박 특구", video=True),
]


def _matches(row: dict, q: str, columns: tuple[str, ...]) -> bool:
    return not q or any(q.lower() in str(row.get(c, "")).lower() for c in columns)


def _page(rows: list[dict], after, limit):
    rows = sorted(rows, key=lambda r: r["id"])
    if after is not None:
        rows = [r for r in rows if r["id"] > after]
    return [dict(r) for r in rows[:limit]]


class FakeRepo:
    def __init__(self):
        self.spots = [dict(spot) for spot in SPOTS]
        self.vessels = [dict(v) for v in VESSELS]
        self.scenes = [dict(s) for s in SCENES]
        self.now = [dict(n) for n in NOW]
        self.calls: list[str] = []   # 어떤 함수가 불렸는지 (테스트에서 확인)
        self.log: list[dict] = []    # 관리자 변경 기록
        self.log_broken = False      # True 면 기록 표가 없는 것처럼(005 를 아직 안 돌린 운영 DB)
        self.rates: dict[tuple[str, str], int] = {}   # 사용량 셈 (key, bucket) → 숫자
        self.rate_shared = False     # False 면 셈 표가 없는 것처럼(006 을 아직 안 돌린 DB) → 서버가 메모리로 셈

    # ---------- 특수선 ----------
    def list_vessels(self, include_hidden=False):
        return [dict(v) for v in self.vessels if include_hidden or not v["hidden"]]

    def get_vessel(self, vessel_id, include_hidden=False):
        found = next((v for v in self.vessels if v["id"] == vessel_id), None)
        return dict(found) if found and (include_hidden or not found["hidden"]) else None

    def _vessels(self, q, hidden):
        return [v for v in self.vessels if _matches(v, q, ("name", "role", "why"))
                and (hidden is None or v["hidden"] == hidden)]

    def page_vessels(self, q="", hidden=None, after=None, limit=21):
        self.calls.append("page_vessels")
        return _page(self._vessels(q, hidden), after, limit)

    def count_vessels(self, q="", hidden=None):
        self.calls.append("count_vessels")
        return len(self._vessels(q, hidden))

    def update_vessel(self, vessel_id, changes):
        for v in self.vessels:
            if v["id"] == vessel_id:
                v.update(changes, updated_at="2026-12-07T00:00:00+00:00")
                return dict(v)
        return None

    # ---------- 장면 ----------
    def _scenes(self, vessel_slug):
        if not vessel_slug:
            return self.scenes
        vessel = next((v for v in self.vessels if v["slug"] == vessel_slug), None)
        return [s for s in self.scenes if vessel and s["vessel_id"] == vessel["id"]]

    def page_scenes(self, vessel_slug=None, after=None, limit=21):
        return _page(self._scenes(vessel_slug), after, limit)

    def count_scenes(self, vessel_slug=None):
        return len(self._scenes(vessel_slug))

    def get_scene(self, scene_id):
        scene = next((s for s in self.scenes if s["id"] == scene_id), None)
        if scene is None:
            return None
        return {**scene, "vessel": self.get_vessel(scene["vessel_id"], include_hidden=True)}

    # ---------- 소식 카드 ----------
    def _now(self, q, hidden, year):
        return [n for n in self.now if _matches(n, q, ("tag", "title", "body"))
                and (hidden is None or n["hidden"] == hidden) and (not year or n["year"] == year)]

    def page_now(self, q="", hidden=None, year=None, after=None, limit=21):
        return _page(self._now(q, hidden, year), after, limit)

    def count_now(self, q="", hidden=None, year=None):
        return len(self._now(q, hidden, year))

    def get_now(self, item_id):
        found = next((n for n in self.now if n["id"] == item_id), None)
        return dict(found) if found else None

    def insert_now(self, row):
        new = {"id": max((n["id"] for n in self.now), default=0) + 1, "video_href": None, "video_label": None,
               "hidden": False, "created_at": None, "updated_at": None, **row}
        self.now.append(new)
        return dict(new)

    def update_now(self, item_id, changes):
        for n in self.now:
            if n["id"] == item_id:
                n.update(changes, updated_at="2026-12-07T00:00:00+00:00")
                return dict(n)
        return None

    # ---------- 관리자 변경 기록 ----------
    def insert_admin_log(self, row):
        if self.log_broken:
            raise RuntimeError("relation admin_log does not exist")
        new = {"id": len(self.log) + 1, "at": "2026-12-07T00:00:00+00:00", "who": "", **row}
        self.log.append(new)
        return dict(new)

    def page_admin_log(self, before=None, limit=21):
        if self.log_broken:
            raise RuntimeError("relation admin_log does not exist")
        rows = [dict(r) for r in reversed(self.log) if before is None or r["id"] < before]
        return rows[:limit]

    def count_admin_log(self):
        return len(self.log)

    # ---------- 사용량 셈 ----------
    def bump_rate(self, key, bucket):
        if not self.rate_shared:
            raise RuntimeError("function bump_rate does not exist")
        self.calls.append("bump_rate")
        self.rates[(key, bucket)] = self.rates.get((key, bucket), 0) + 1
        return self.rates[(key, bucket)]

    def read_rate(self, key, bucket):
        if not self.rate_shared:
            raise RuntimeError("relation rate_counts does not exist")
        return self.rates.get((key, bucket), 0)

    # ---------- 관광지 (수업 샘플) ----------
    def list_spots(self, page=1, size=20):
        start = (page - 1) * size
        return self.spots[start : start + size], len(self.spots)

    def get_spot(self, spot_id):
        return next((s for s in self.spots if s["id"] == spot_id), None)
