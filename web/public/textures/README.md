# 텍스처 출처

| 파일 | 출처 | 라이선스 |
|---|---|---|
| `waternormals.jpg` | three.js 공식 예제 `examples/textures/waternormals.jpg` (https://github.com/mrdoob/three.js, r170) | MIT (three.js authors) |
| `sky_overcast_2k.hdr` | Poly Haven "Kloofendal Overcast (Pure Sky)" 2K, Greg Zaal (https://polyhaven.com/a/kloofendal_overcast_puresky) | CC0 (저작권 없음) |

- `waternormals.jpg`: 3D 쇼룸 바다의 잔물결 무늬(노멀 맵). 못 불러오면 코드로 만든 무늬(`lib/showroom.ts` 의 `waterNormalPixels`)로 대신합니다.
- `sky_overcast_2k.hdr`: 흐린 날 실사 하늘. 쇼룸 배경과 배 조명(환경광)으로 씁니다. 흐린 날이라 햇빛 눈부심이 없습니다.
