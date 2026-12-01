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


class FakeRepo:
    def __init__(self):
        self.spots = [dict(spot) for spot in SPOTS]
        self.vessels = [dict(v) for v in VESSELS]
        self.scenes = [dict(s) for s in SCENES]

    def list_vessels(self):
        return self.vessels

    def get_vessel(self, vessel_id):
        return next((v for v in self.vessels if v["id"] == vessel_id), None)

    def list_scenes(self, page=1, size=20, vessel_slug=None):
        rows = self.scenes
        if vessel_slug:
            vessel = next((v for v in self.vessels if v["slug"] == vessel_slug), None)
            rows = [s for s in rows if vessel and s["vessel_id"] == vessel["id"]]
        start = (page - 1) * size
        return rows[start : start + size], len(rows)

    def get_scene(self, scene_id):
        scene = next((s for s in self.scenes if s["id"] == scene_id), None)
        if scene is None:
            return None
        return {**scene, "vessel": self.get_vessel(scene["vessel_id"])}

    def list_spots(self, page=1, size=20):
        start = (page - 1) * size
        return self.spots[start : start + size], len(self.spots)

    def get_spot(self, spot_id):
        return next((s for s in self.spots if s["id"] == spot_id), None)
