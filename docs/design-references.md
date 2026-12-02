# 3D 쇼룸 · 개념 도면 참고자료 (12-01 조사)

배 모형과 도면을 "그럴듯한 전문 형식"으로 만들기 위해 참고한 자료입니다.
그림 · 도면을 그대로 가져오지 않고 **형식과 배치만** 참고했습니다. (학습용 개념 설계 · 트윈쉽스의 실제 설계 아님)

## 1. 전문 선박 도면(일반배치도, General Arrangement) 형식

| 자료 | 참고한 점 |
|---|---|
| [14.00m Catamaran Workboat GA (Macduff Ship Design)](https://www.macduffshipdesign.com/wp-content/uploads/2018/06/14.00m-Catamaran-Workboat-Lily-Mae-Ga.pdf) | 쌍동 작업선 GA: 표제란(도면명 · 작성 · 날짜 · 도면번호 · 축척), 개정표 |
| [R/V Hugh R. Sharp GA (University of Delaware)](https://www.udel.edu/content/dam/udelImages/ceoe/documents/marine-operations/rvSharp-GeneralUpper.pdf) | 테두리 칸 번호, 도면번호 · 개정 · 축척 칸 |
| [Pilot boat GA (San Francisco Bar Pilots)](https://bopc.ca.gov/wp-content/uploads/sites/41/2020/10/4-2-Pi21-San-Fran-GA-EM-13-08-20-R-1.pdf) | 외형 측면도(Outboard profile) · 갑판 평면도를 한 장에, 늑골(프레임) 번호를 위쪽에 |
| [MCA 대형 요트 제출 도면 목록](https://assets.publishing.service.gov.uk/media/5f3fb22be90e072ec816c4c7/MSF1132-large-charter-yachts-drawing-list.pdf) | GA 가 기본 제출 도면임 |

우리 도면에 넣은 것: 표제란, 주요 요목표(전장 · 폭 · 깊이 · 흘수 · 선형 · 추진, 모두 가정), 늑골 번호(FR), 기준선 BL · 설계 수선 DWL · 중심선 CL, 전장 · 폭 치수선, 구획 이름(안쪽 부품), 단면선 · 수선(선도).

## 2. 배 모양 참고

| 배 | 자료 | 참고한 점 |
|---|---|---|
| 부유물 수거 무인선 | [The Ocean Cleanup Interceptor (ASME)](https://www.asme.org/topics-resources/content/intercepting-water-plastic-pollution), [Baird Maritime 리뷰](https://www.bairdmaritime.com/amp/story/security/emergency-services/pollution-control/vessel-review-interceptor-003-autonomous-catamarans-take-on-river-cleanup-duties-in-southeast-asia) | 쌍동선 가운데 컨베이어 → 수거함, 전자장비는 태양광 |
| 부유물 수거 무인선 | [ATRON 무인 수상정 논문 (Frontiers, 2025)](https://www.frontiersin.org/journals/robotics-and-ai/articles/10.3389/frobt.2025.1718177/full) | 앞쪽 깔때기 → 돌기 달린 벨트 → 수거함 |

## 3. 하늘 · 바다 소재

| 파일 | 출처 | 라이선스 |
|---|---|---|
| `web/public/textures/sky_overcast_2k.hdr` | [Poly Haven, Kloofendal Overcast (Pure Sky)](https://polyhaven.com/a/kloofendal_overcast_puresky) | CC0 |
| `web/public/textures/waternormals.jpg` | three.js 공식 예제 | MIT |

흐린 날 하늘을 고른 이유: 햇빛 눈부심 없이 배 모양이 고르게 보이도록(사용자 피드백).

## 4. 배 실사 재질 (12-02 추가)

`python tools/fetch_textures.py` 로 내려받아(`tools/.cache/`, git 제외) 블렌더가 glb 안에 담습니다. 모두 [Poly Haven](https://polyhaven.com) CC0(출처 표시 없이 사용 가능)이지만 기록해 둡니다.

| 쓰는 곳 | 재질 | 작가 |
|---|---|---|
| 티크 갑판 · 탁자 · 수영 발판 | [Wood Floor Deck](https://polyhaven.com/a/wood_floor_deck) | Dimitrios Savva |
| 인력이송선 갑판(다이아몬드 철판) | [Metal Plate](https://polyhaven.com/a/metal_plate) | Rob Tuytel |
| 미끄럼방지 갑판 | [Anti Skid Tiles](https://polyhaven.com/a/anti_skid_tiles) | Amal Kumar |
| 방현재 · 범퍼 · 고무 | [Rubberized Track](https://polyhaven.com/a/rubberized_track) | Charlotte Baglioni |
| 그늘막 · 쿠션 · 좌석 천 | [Rough Linen](https://polyhaven.com/a/rough_linen) | colormass, Rico Cilliers |

틈새 그늘은 사진이 아니라 블렌더에서 직접 계산해 구운 것입니다(`bake_ao`). 녹물 · 때 같은 오염 표현은 "프라모델처럼 깨끗하고 정교하게"라는 피드백(12-02)에 따라 넣지 않습니다.
