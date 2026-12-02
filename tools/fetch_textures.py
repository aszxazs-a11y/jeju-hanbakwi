"""배 모형에 입힐 실사 재질 사진을 Poly Haven(CC0, 출처 표시 없이 써도 되는 무료 재질)에서 내려받습니다.

실행(저장소 맨 위 폴더):  python tools/fetch_textures.py
결과: tools/.cache/textures/<재질>_<종류>_1k.jpg  + textures.json (실제 크기 · 작가)
  - 이 폴더는 git 에 올리지 않습니다(용량이 커서). 블렌더 스크립트가 읽어 glb 안에 담습니다.
  - 파일이 없으면 블렌더 스크립트는 단색 재질로 대신 만듭니다.
"""
import hashlib
import json
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / "tools" / ".cache" / "textures"
API = "https://api.polyhaven.com"
HEADERS = {"User-Agent": "jeju-ship-showroom-textures/1.0"}

# 재질 이름: 내려받을 종류. Diffuse(색) 는 색을 그대로 쓰는 것만(나머지는 우리 도장 색 + 요철 · 거칠기만 빌림)
ASSETS = {
    "wood_floor_deck": ["Diffuse", "nor_gl", "Rough"],  # 티크 갑판
    "metal_plate": ["nor_gl", "Rough"],  # 작업선 다이아몬드 철판 갑판
    "anti_skid_tiles": ["nor_gl", "Rough"],  # 레저선 · 쉼터 미끄럼방지 갑판
    "rubberized_track": ["nor_gl", "Rough"],  # 방현재 · 고무 매트 · 범퍼
    "rough_linen": ["nor_gl", "Rough"],  # 그늘막 · 쿠션 천
}


def get_json(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=HEADERS), timeout=30) as r:
        return json.loads(r.read().decode("utf-8"))


def download(url, path, md5):
    if path.exists() and hashlib.md5(path.read_bytes()).hexdigest() == md5:
        return "있음"
    with urllib.request.urlopen(urllib.request.Request(url, headers=HEADERS), timeout=60) as r:
        data = r.read()
    if hashlib.md5(data).hexdigest() != md5:  # 받다가 깨진 파일은 쓰지 않음
        raise RuntimeError(f"내려받은 파일이 깨졌어요: {url}")
    path.write_bytes(data)
    return f"{len(data) // 1024}KB"


def main():
    CACHE.mkdir(parents=True, exist_ok=True)
    meta = {}
    for asset, kinds in ASSETS.items():
        info = get_json(f"{API}/info/{asset}")
        files = get_json(f"{API}/files/{asset}")
        meta[asset] = {
            "name": info["name"],
            "size_m": [d / 1000 for d in info["dimensions"]],  # 사진 한 장이 실제로 덮는 크기(m)
            "authors": list(info["authors"]),
            "license": "CC0",
            "page": f"https://polyhaven.com/a/{asset}",
            "maps": {},
        }
        for kind in kinds:
            f = files[kind]["1k"]["jpg"]
            path = CACHE / f"{asset}_{kind}_1k.jpg"
            print(asset, kind, download(f["url"], path, f["md5"]))
            meta[asset]["maps"][kind] = path.name
    (CACHE / "textures.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8")
    print("저장:", CACHE)


if __name__ == "__main__":
    main()
