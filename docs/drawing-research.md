# 도면 디벨롭 조사 — 현업 소형선 도면은 무엇을, 얼마나 그리나

(12-02 조사 · 학습용 · 트윈쉽스의 실제 설계 아님)

지금 우리 도면은 **한 장짜리 일반배치도(GA)** 예요. 측면도 · 갑판 평면도 · 정면도 · 내부 측면도 · 요목표 · 구획표가 들어 있어요.
실제 20m 안팎 배는 **도면이 여러 장인 세트**로 나오고, 한 장 안에도 기호 · 약어 · 치수가 훨씬 빽빽해요.
이 문서는 ① 현업에서 어떤 도면을 만드는지 ② 샘플을 어디서 · 어떤 조건으로 구하는지 ③ 우리 배에 맞게 어떻게 바꿔 쓰는지를 정리합니다.

---

## 1. 현업에서 만드는 도면 (소형선 기준)

### 승인 기관이 요구하는 도면
| 출처 | 대상 | 제출 도면 |
|---|---|---|
| 영국 MCA [MGN 629 Part 2](https://assets.publishing.service.gov.uk/media/5efa0ed8d3bf7f76960c6a67/MGN629_Part_2_Drawings_markings_trials_R07.20.pdf) | 15–24m 작업선 · 도선선 | **일반배치도, 선도(Lines plan), 구조 측면 · 갑판도, 횡단면 · 격벽도** + 배수구 배치, 조타기 · 타, 프로펠러 · 축 · 베어링, 빌지 배관, **전기 배치**, 기술 설명 · 계산서, 개요 사양서 |
| 미국 해안경비대 [46 CFR 177.202](https://www.law.cornell.edu/cfr/text/46/177.202) | 소형 여객선 | 외형 측면도, 내부 측면도, 갑판 배치도, (필요시) 중앙 횡단면도. 19.8m 이하는 스케치 · 사진 · 선도로 대신할 수 있음 |
| 미국 해안경비대 [46 CFR 91.55-5](https://www.law.cornell.edu/cfr/text/46/91.55-5) | 화물선 | 중앙 횡단면, 부재 치수도 등 선체 구조 |
| 아이슬란드 교통청 [기술 자료](https://island.is/en/technical-data-for-ships-and-boats) | 새로 짓는 배 | 일반배치도, 중앙 횡단면도 + 요청 서류 |
| 한국 | 선박안전법 · 한국선급(KR) 규칙 | 해수부 고시 「알루미늄선의 구조기준」이 있음. KR 「고속경구조선 규칙」의 승인 도면 목록은 공개 검색으로 찾지 못함 → **KR 누리집 규칙 원문에서 확인 필요** |

### 실제 납품 도면 세트 (캐나다 정부 도선선 사양서)
캐나다 태평양도선청이 낸 **20m 미만 도선선** 건조 사양서([Appendix B, 218-038](https://canadabuys.canada.ca/documents/pub/att/2018/10/26/7f71cae3e81f524a2d913bf21f8d7f78/appendix_b_-_218-038_ppa_new_pilot_boat_specification_rev_1_-_final.pdf), 115절 DOCUMENTS)는 조선소가 인도 후 4주 안에 아래 "완성 도면(as-built)"을 내도록 정해요. **크기가 우리 배(10–20m)와 같아서 가장 현실적인 기준**입니다.

1. 일반배치도 (General Arrangement)
2. 탱크 배치도 (Tank Plan)
3. 구조 배치 · 단면도 (Structural Arrangement and Sections)
4. 기관실 배치도 (Machinery Arrangement)
5. 축계 배치도 (Shafting Arrangement)
6. 도킹 도면 (Docking Plan) — 육상 거치대 받침 위치
7. 안전 배치도 (Safety Plan)
8. 사람 건져 올리기 장치 (Pilot retrieval system) — 우리 배로 치면 **해녀 승하선 · 쓰레기 수거 장치**
9. 시야선 도면 (Sightlines drawing) — 조타석에서 앞이 얼마나 보이는지
10. 계통도: 연료, 빌지 · 밸러스트 · 소화, 오수 · 슬러지, 윤활유, 냉각, **전기 단선도(Electrical one line)**, 압축공기, 냉난방
11. 복원성 자료(Stability book), 시험 · 시운전 보고서

### 실제 GA 한 세트에 들어가는 것 (글자로 뽑아 확인한 샘플)
| 샘플 | 무엇 | 쓸 수 있는 조건 |
|---|---|---|
| Glosten, [샌프란시스코 도선 기지선 GA · 탱크 배치도 Rev A](https://bopc.ca.gov/wp-content/uploads/sites/41/2026/03/22115.01-070-01_General-Arrangement-Tank-Plan_RevA_signed-1.pdf) (2025, 110피트) | 5장 세트: 외형 측면도 → 주갑판 · 그 위 → 조타실 갑판 · 갑판실 지붕 → 주갑판 아래 → 탱크 | 저작권 표시 없음, 캘리포니아 주 기관 공개 자료 → **보고 배우기만**, 베끼지 않음 |
| Camarc / Snow & Co, [67피트 도선선 GA](https://bopc.ca.gov/wp-content/uploads/sites/41/2020/10/4-2-Pi21-San-Fran-GA-EM-13-08-20-R-1.pdf) (2020) | 한 장: 외형 측면도 · 측면도 · 주갑판 · 아래 갑판 · 요목, 1:50 @ A1 | **"©All rights reserved"** → 보고 배우기만 |
| 캐나다 해안경비대, [CCGS Griffon GA 732905 시트 02](https://canadabuys.canada.ca/documents/pub/att/2022/04/19/ff4e386e550ee474fd7a3faf7352d311/drawing_732905_02.pdf) | 큰 배(늑골 130개)지만 표기 방식 교본: 탱크 이름 · 수밀 격벽 · 탈출구 · 약어표 100여 개 · 개정 기록 | 캐나다 정부 저작물(Crown copyright) → **보고 배우기만** |

이 샘플들에서 공통으로 보이는 "현업 도면의 문법"(내용이 아니라 표기 방식 — 이것을 우리 도면에 옮깁니다):

- **시트 나눔**: 측면도 1장 + **갑판마다 평면도 1장**(지붕 / 주갑판 / 주갑판 아래) + 탱크 · 구획 1장. 시트마다 "1 of 5" 같은 번호
- **늑골 번호 눈금**이 측면도 · 평면도 위아래에 같이 붙음(0 … 18), 격벽은 `WT BHD`, `Bkhd` 로 늑골 번호와 함께
- **기준선 3개**: `Baseline`(BL), `DWL`, `CL` — 우리 도면에 이미 있음
- **문 · 출입구**: 수밀문 `WT DOOR`, 볼트 해치 `BOLTED HATCH`, 바닥과 같은 높이 탈출 해치 `FLUSH ESCAPE HATCH`, 문이 열리는 호(원호)
- **오르내리기**: 수직 사다리 `VL UP / VL DN`, 계단 `UP / DN` 화살표
- **설비 윤곽 + 이름**: 발전기 `200 kW GENSET`, 배터리실 `BATTERY ROOM`, 조타기실, 소방 펌프, 배전반 `AC SWBD / DC SWBD`, 크레인, 구명뗏목 `10-PERSON LIFERAFT, P/S`, 구조정 `18' R.I.B.`, 익수자 구조 `M.O.B. LIFE SLING`
- **표기 약속**: `P/S`(좌현 · 우현 양쪽), `TYP`(같은 것이 여러 개), `(ABV)`(위에 있음), `(BELOW)`, `(OVER)`, `@ 31'-0" ABL`(기준선 위 높이)
- **위험 구역**: 배터리실 배기구 둘레 `HAZARDOUS AREA` 원 — **전기 · 수소 배에서 꼭 나오는 표기**
- **요목표**(PRINCIPAL CHARACTERISTICS): 전장 · 폭(형폭 / 방현재 포함) · 깊이 · 흘수 · 출력 · 탱크 용량 · 정원
- **참고 도면 목록**(REFERENCES): "기술 사양서 Rev A", "기관 배치도 Rev A"처럼 다른 도면 번호를 적음
- **표제란**: 발주처 · 배 이름 · 도면 이름 · 도면 번호(`22115.01-070-01` = 프로젝트.분류-번호) · 축척(`1/8" = 1'-0"`, `1:50 @ A1`) · 작성/검토/승인자 · 날짜 · 시트 · 개정
- **개정표**: 개정 기호 · 설명 · 날짜 · **변경 위치(ZONE)** — 테두리 칸 번호(A–D, 1–8)로 위치를 말함 (우리 도면에 칸 번호는 이미 있음)
- **약어표**(LIST OF ABBREVIATIONS): 도면에 쓴 약어 풀이

### 도면 기호 표준
- **안전 배치도 기호**: IMO 결의 [A.952(23)](https://wwwcdn.imo.org/localresources/en/OurWork/Safety/Documents/A.23_Res.952.pdf)(소화 · 구명 · 탈출 기호, IMO 누리집 무료) = ISO 17631. 탈출 표지는 [A.1116(30)](https://wwwcdn.imo.org/localresources/en/OurWork/Safety/Documents/A_1116_30.pdf)(ISO 7010 · ISO 24409 기반). **도면에 기호 설명표(legend)를 반드시 같이 넣으라**고 적혀 있음
- **선도(Lines plan)**: 측면 선도(Sheer plan) · 반폭 선도(Half-breadth plan) · 정면 선도(Body plan) 3개 뷰에 늑골 단면선(Station) · 수선(Waterline) · 종단선(Buttock) 3종 선을 서로 맞물려 그림. 정면 선도는 **뒤쪽 절반 단면은 왼쪽, 앞쪽 절반은 오른쪽**. 오프셋 표(Table of offsets)가 함께 나옴([MIT 2.700](https://ocw.mit.edu/courses/2-700-principles-of-naval-architecture-fall-2014), [FreeCAD Ship 튜토리얼](https://wiki.freecad.org/FreeCAD-Ship_s60_tutorial))

---

## 2. 샘플 구하는 방법 (어디서 · 어떤 조건으로)

| 방법 | 어디 | 무엇을 얻나 | 쓰는 조건 |
|---|---|---|---|
| **정부 입찰 · 사업 공개 자료** | 캐나다 [CanadaBuys](https://canadabuys.canada.ca/), 캘리포니아 [BOPC](https://bopc.ca.gov/) 같은 공공 기관 누리집 | 실제 사양서 · GA · 납품 도면 목록 | 대부분 저작권 있음 → 표기법 · 구성만 배움 |
| **한국 공공 조달** | [나라장터](https://www.g2b.go.kr/) 관공선(어업지도선 · 청항선 · 순찰선) "기본 및 실시설계 용역" 공고의 첨부 과업지시서 · 사양서 | 국내 관공선 납품 도면 목록 · 표기 용어(한글) | 공고 원문에서 직접 확인. 첨부 도면이 있으면 공공누리 유형 확인 |
| **해수부 표준어선형 공모 수상작** | 해양수산부 누리집 고시 (9.77톤 연안어선 GA · 총톤수 계산서, 2020–2022) — 보도자료([2022](https://www.fnnews.com/news/202212201100384851)) | **국내 소형선 GA 실물**(한글 도면) | 어업인 활용 목적 공개. 누리집에서 파일 위치 · 공공누리 유형 확인 필요(검색으로는 파일 위치를 못 찾음) |
| **FAO 어선 설계 모음** | [FAO Fishing Vessel Design Database](https://www.fao.org/fishing-safety/about/vessels-and-equipment/en)(설계 250개 이상, 상당수가 건조용 도면 세트), [5.7m 무갑판선](https://www.fao.org/4/t0530e/t0530e13.htm), [FAO 기술보고서 134 · 239](https://www.fao.org/4/y5649e/y5649e00.htm) | GA · 선도 · 오프셋 · 구조도 **전체 세트** | FAO 자료는 보통 CC BY-NC-SA 3.0 IGO(비영리 · 출처 · 같은 조건) — **설계마다 표기 확인**. 목록 페이지는 자동 읽기가 막혀 있어 브라우저로 직접 열어 봐야 함 |
| **미국 공공 도면 보관소** | [미 해안경비대 역사관](https://www.history.uscg.mil/Our-Collections/Documents-Publications/igphoto/2002205595)(30피트 UTB 예비 도면, 공공 저작물 표기), [미 국립문서보관소 선박 도면](https://www.archives.gov/research/cartographic/ship-plans), [ECU 해군 40피트 단정](https://digital.lib.ecu.edu/35643)(GA · 선도 · 오프셋 · 단면) | 옛 소형정 도면 실물 | 미 연방 정부 저작물은 공공 저작물. ECU 는 "All Rights Reserved" 표기 → 보기만 |
| **조선소 · 설계사 제품 자료** | [Incat Crowther IC17078](https://www.incatcrowther.com/products/ic17078/)(20m CTV), [Damen 제품 자료](https://medialibrary.damen.com/asset/3e3fbbc4-3036-4d04-919b-741b61136396/crew-transfer-vessel-damen-trading-07830.pdf), [BMT 32m CTV](https://www.bmt.org/media/7537/32m-crew-transfer-vessel.pdf), [ST Engineering CTV](https://stengg.com/getmedia/27ff45f0-ff06-47e2-9807-927598caf9f9/Crew-Transfer-Vessel.pdf) | 같은 종류 배의 GA 그림 · 요목 | 회사 저작물 → 배치 아이디어만 |
| **열린 논문** | MDPI · Frontiers (CC BY 표기 논문) — 수소 쌍동 여객선, [ATRON 수거 쌍동선](https://www.frontiersin.org/journals/robotics-and-ai/articles/10.3389/frobt.2025.1718177/full) | 계통도 · 배치 개념도 | CC BY 면 출처를 밝히고 고쳐 쓸 수 있음(**논문마다 라이선스 확인**) |
| **위키미디어 공용** | [Category: General arrangements](https://commons.wikimedia.org/wiki/Category:General_arrangements), [Technical drawings of ships](https://commons.wikimedia.org/wiki/Category:Technical_drawings_of_ships) | 오래된 공공 저작물 GA · 선도 | 파일마다 라이선스 틀 확인 |

**자료 다루는 규칙**
- 받은 원본 도면은 **저장소에 올리지 않습니다**. 링크와 "무엇을 배웠는지"만 이 문서에 적어요.
- 샘플 위에 대고 그리거나(트레이싱) 배치를 그대로 옮기지 않아요. 가져오는 것은 **표기 문법**(시트 구성 · 기호 · 약어 · 표제란 · 선 종류)뿐이에요. 내용은 우리 3D 모형과 선형 숫자에서 나옵니다.
- 트윈쉽스 도면 · 로고 · 문장은 쓰지 않아요. 모든 시트에 "학습용 개념 도면 · 트윈쉽스의 실제 설계가 아닙니다"를 둡니다.
- 숫자는 두 종류만 씁니다. ① 우리 선형 숫자(`hulls.json`)와 모형에서 **계산한 값**(길이 · 폭 · 체적 → "가정"으로 표시) ② 도면 약속(늑골 간격 등, "가정"). 성능(속력 · 출력 · 부재 두께)은 지어내지 않아요.

---

## 3. 우리 배에 맞게 각색하는 방법

### 배마다 비교할 실제 배 종류
| 우리 배 | 닮은 실제 배 | 그 배의 도면에서 가져올 것 |
|---|---|---|
| 해녀작업지원선 (12m) | 도선선 · 다이빙 지원선 | 승하선 장치 도면(사람 건져 올리기), 갑판 평면의 사다리 · 손잡이 · 발판 기호 |
| 해상 부유 쉼터 (지름 6m) | 계류 부유 플랫폼 · 폰툰 | 계류 배치(닻줄 · 부표), 원형 평면에 각도 눈금(0–360°) |
| 부유물 수거 무인선 (10m) | Interceptor, Damen Multi Cat 류 쌍동 작업선 | 쌍동선 단면(두 선체 + 가로 구조), 장비 배치(컨베이어 · 수거통) 도면 |
| 해상풍력 인력이송선 (20m) | CTV (Incat Crowther · Damen · BMT) | 갑판별 평면, 선수 승선 구역, **수소 탱크 위험 구역 표기**, 시야선 도면 |
| 전기추진 레저선 (14m) | Optima e14 류 전기 보트 | 배터리실 · 모터 배치, 전기 단선도 |

### 데이터 → 도면 흐름
```
hulls.json (선형 숫자) ──▶ 선도 3면 + 오프셋 표 · 늑골 단면 · 탱크 용량(계산값, 가정)
블렌더 모형 + 표시(userData) ──▶ GA 평면(갑판별) · 기호(문 · 해치 · 사다리 · 계선주 · 구명장비 · 등)
  - 지금: label(이름표), interior(안쪽), shell(겉), hull(선형)
  - 더할 것: sym="door|hatch|ladder|bollard|liferaft|lifering|light|extinguisher|vent", deck="roof|main|below"
안쪽 부품 이름표 ──▶ 구획표 · 탱크 배치도 · 계통도(배터리 → 인버터 → 모터, 수소 탱크 → 연료전지 → 직류 모선)
```
샘플에서 배운 것을 "규칙"으로 바꿔 코드에 넣습니다(예: 늑골 번호는 측면도 위 · 평면도 아래 둘 다, 양쪽에 같은 장비면 `P/S` 한 번만 적기, 겹치는 이름은 지시선으로 빼기).

### 만들 시트와 순서 (한 번에 하나씩)
| 순서 | 시트 | 무엇을 그리나 | 데이터 | 비고 |
|---|---|---|---|---|
| 1 ✅ | **선도 · 오프셋 표** (JJ-0n-LP-003, SHEET 3 OF 7) | 측면 선도 · 반폭 선도 · 정면 선도, 단면선 11개 · 수선 4~6개 · 버톡선 3개 · 현호선, 오프셋 표 | `hulls.json` 만으로 계산 | 숫자를 지어낼 필요가 없어 가장 정직하고, 현업 느낌이 가장 크게 남 |
| 2 ✅ | **GA 기호 · 약어표** (SHEET 2 에) | 문(벽 틈 + 바깥으로 연 문짝 + 닫히는 호) · 해치(X 친 사각) · 사다리(VL) · 계선주(쌍기둥) · 구명환 · 구명뗏목(LR), 기호 설명표(약어 · 개수) | 블렌더 모형에 `sym` 빈 점(`tools/build_ships_blender.py` 의 `sym()`) → glb 다시 만듦 → `lib/gaSymbols.ts` · `components/GaSymbol.tsx` | (12-03) 1번 시트 오른쪽 칸이 꽉 차서 갑판별 평면도(주갑판 단면)에 그림. 항해등은 안전 배치도에, `P/S · TYP · ABV` 표기와 지시선은 아직 ⏳ |
| 3 ✅ | **갑판별 평면도 여러 장** (SHEET 2) | 지붕 · 주갑판 · 갑판 아래(탱크 윗면) 평면을 따로, 시트 번호 "n of m", 시트 고르는 탭 | 모형 높이로 잘라 위에서 투영 | 도면 창에 시트 넘기기 |
| 4 ✅ | **탱크 · 구획 배치도** (SHEET 5) | 배터리실 · 수소 탱크 · 청수 · 오수 · 빈 공간(VOID), 용량은 형상에서 계산("가정") | 안쪽 부품 크기 | 수소 · 배터리 **위험 구역** 표기 |
| 5 ✅ | **안전 배치도** (SHEET 6) | IMO A.952 기호: 구명환 · 구명뗏목 · 소화기 · 비상 탈출로 · 집합 장소, 기호 설명표 | `sym` 표시 | 기호는 IMO 공개 결의를 보고 단순하게 다시 그림 |
| 6 ✅ | **추진 · 전기 계통도(단선도)** (SHEET 7) | 태양광 · 배터리 · 인버터 · 모터 / 수소 탱크 · 연료전지 · 직류 모선, 차단기 기호 | 배마다 SPECS | 정격 숫자는 쓰지 않음 |
| + ✅ | **정수력 곡선 · 표** (SHEET 4) | 흘수별 배수량 · 부심 · 수선면적 · 메타센터 · 계수 | `hulls.json` 을 스테이션 단면 넓이로 적분 | 조사 뒤에 더함. 계산 값이라 지어낸 숫자 없음(배 무게를 몰라 DWL 은 가정) |
| 7 ⏸ | 구조 배치 · 중앙 횡단면 | 늑골 · 종통재 · 격벽 배치 모양 | — | **부재 두께 같은 숫자는 지어내야 하므로 보류**. 그린다면 "배치 개념, 치수 없음" |

(12-02) 1단계 완료: `web/src/lib/linesPlan.ts`(계산 · 테스트) · `components/LinesPlan.tsx`(시트) · 도면 창을 시트가 펼쳐져 쌓이는 도면 세트로(1 일반배치도 · 2 선도, 시트 번호로 이동). 실제 선도 관례대로
- 스테이션 10칸(0 = AP 선미, 10 = FP 선수), 가운데 ⊗ 표시
- 수선은 흘수의 절반 간격(WL2 = DWL)
- 버톡선은 반폭의 1/4 · 2/4 · 3/4 (50mm 단위)로, 뱃머리에서 현측까지 올라가 끝남
- 정면 선도는 왼쪽 선미 쪽 · 오른쪽 선수 쪽
- 쌍동선 한쪽 선체처럼 가는 선체는 정면 선도만 확대하고 "축척 ×n" 표기(반폭도는 스테이션이 맞아야 해서 같은 축척)

(12-02) 2차: 도면 세트를 7장으로(1 GA · 2 갑판별 평면도 · 3 선도 · 4 정수력 곡선 · 5 탱크 · 구획 · 6 안전 · 7 계통도). 배 5척 모두 같은 세트.
- 갑판별 평면도: 3D 모형을 갑판 위 1.2m(주갑판) · 갑판 바로 아래에서 수평으로 잘라 위에서 봄(`lib/deckPlans.ts`, `components/PlanCanvas.tsx`)
- 정수력: 바닷물 1.025 t/m³, 트림 없음, 쌍동선은 선체 간격(`hulls.json` 의 `spacing`)까지 넣은 가로 관성(`lib/hydrostatics.ts`)
- 탱크 · 구획: 구획 용적 = 선체 안쪽 형상 용적(외판 · 구조 빼지 않음), 배터리 · 수소 · 연료전지는 위험 구역(`lib/tankPlan.ts`)
- 안전: 배치 원칙(양현 구명환, 선미 집합 장소, 객실 옆 소화기, 위험 구역 고정식 소화 · 가스 감지, 좌현 빨강 · 우현 초록 항해등)만 따른 개념 배치. 무인선은 사람용 구명 설비 없음(`lib/safetyPlan.ts`). 블렌더 `sym` 표시 없이 모형 부품 위치로 정해서 2단계(GA 기호)는 남음
- 계통도: 모형 · 역할 설명에 있는 장비만, 정격 숫자 없음(`lib/systems.ts`)

### 확인 방법
- 시트마다 위 "현업 도면의 문법" 목록으로 빠진 것을 체크
- 선도: 같은 점이 세 뷰에서 맞물리는지(예: 수선 2 의 반폭 = 정면 선도에서 그 높이의 폭) 테스트로 확인
- 실제 화면: 1280 × 800 · 휴대폰 폭에서 글자가 겹치지 않는지

---

## 4. 아직 못 한 것 (⏳)
- 원본 PDF 를 그림으로 열어 보지는 못함(이 컴퓨터에 PDF 그림 변환 도구가 없음). 글자(라벨 · 표제란 · 주기)만 뽑아 분석함
- FAO 설계 모음 목록 · 해수부 표준어선형 수상작 파일 위치는 브라우저로 직접 열어 확인해야 함
- 한국선급 소형선 승인 도면 목록은 KR 규칙 원문 확인 필요
