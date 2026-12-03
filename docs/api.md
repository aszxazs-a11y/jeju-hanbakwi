# API 명세 — 제주 한 바퀴

웹(Next.js)과 앱(Flutter)이 함께 쓰는 약속입니다. 서버(FastAPI)는 이 문서대로 응답합니다.

- 로컬 주소: `http://localhost:8000` (안드로이드 에뮬레이터에서는 `http://10.0.2.2:8000`)
- 직접 눌러 보기: `http://localhost:8000/docs`
- 모든 응답은 JSON, 오류는 `{ "detail": "설명" }`
- 로그인이 필요한 주소는 `Authorization: Bearer <Supabase 액세스 토큰>` 헤더가 있어야 하고, 없거나 틀리면 `401`

## 자료 모양

### Spot (관광지)

```json
{
  "id": 1,
  "title": "성산일출봉",
  "category": "관광지",
  "area": "동부",
  "address": "제주특별자치도 서귀포시 성산읍 일출로 284-12",
  "lat": 33.4581,
  "lng": 126.9426,
  "image_url": null,
  "image_credit": null,
  "image_source_url": null,
  "overview": "긴 소개 글",
  "one_liner": "한 줄 소개",
  "theme_tags": ["오름", "바다", "사진"],
  "indoor": false
}
```

- `image_url` 은 `null` 일 수 있습니다(화면은 대체 그림을 보여 줍니다). 값이 있으면 항상 `http` 로 시작하는 완성된 주소입니다. 우리 서버에 있는 사진은 요청이 들어온 서버 주소가 앞에 붙어 옵니다(예: `http://localhost:8000/photos/S001.jpg`, 에뮬레이터에서는 `http://10.0.2.2:8000/photos/S001.jpg`).
- `image_credit` 은 사진의 저작자와 라이선스입니다(예: `"홍길동 · CC BY-SA 4.0"`). 값이 있으면 **상세 화면의 사진 아래에 반드시 보여 줍니다.** `image_source_url` 이 있으면 그 글자를 원본 쪽으로 가는 링크로 만듭니다. 둘 다 `null` 일 수 있습니다.
- `category`: 관광지 · 문화시설 · 축제 · 레포츠 · 쇼핑 · 음식점
- `area`: 제주시 · 서귀포시 · 동부 · 서부

### Itinerary (일정)

```json
[
  {
    "day": 1,
    "date": "2026-12-01",
    "weather": "비",
    "items": [
      { "time": "오전", "spot_id": 12, "title": "아쿠아플라넷 제주", "reason": "비가 와도 즐길 수 있는 실내 코스" }
    ]
  }
]
```

- `time`: 오전 · 점심 · 오후 · 저녁
- `date`, `weather` 는 `null` 일 수 있습니다.

## 주소 목록

| 방법 | 주소 | 로그인 | 설명 |
|---|---|---|---|
| GET | `/health` | - | `{ "status": "ok" }` |
| GET | `/status` | - | 무엇이 연결됐는지 (운영 확인용) |
| GET | `/meta` | - | 화면에서 쓰는 선택지 |
| GET | `/spots` | - | 관광지 목록 |
| GET | `/spots/{id}` | - | 관광지 한 곳 (없으면 404) |
| GET | `/weather` | - | 제주시·서귀포시 오늘부터 4일 날씨 |
| POST | `/agent/plan` | - | AI 일정 짜기 |
| GET | `/me` | 필요 | 로그인한 사용자 |
| GET | `/me/favorites` | 필요 | 찜한 관광지 목록 |
| POST | `/me/favorites` | 필요 | 찜 추가 |
| DELETE | `/me/favorites/{spot_id}` | 필요 | 찜 삭제 |
| GET | `/me/trips` | 필요 | 저장한 일정 목록 |
| POST | `/me/trips` | 필요 | 일정 저장 |
| DELETE | `/me/trips/{id}` | 필요 | 일정 삭제 |

### GET /status

배포한 뒤 문제가 생기면 가장 먼저 여는 주소입니다. 키 값은 나오지 않고 "있다/없다"만 나옵니다.

```json
{ "database": "ok", "spots": 68, "ai": "ai", "login": "on", "photos": 55 }
```

- `database`: `ok` 또는 `error`(DB 주소·키가 틀렸거나 테이블이 없음). `error` 면 `spots` 는 `null`.
- `spots`: 관광지 수. `0` 이면 데이터를 아직 넣지 않은 것.
- `ai`: `ai`(AI 키가 있어 AI 로 일정을 짬) 또는 `rule`(키가 없어 규칙으로만 짬).
- `login`: `on` 또는 `off`(Supabase 설정이 비어 있음).
- `photos`: 서버에 들어 있는 사진 수.

### GET /meta

```json
{
  "themes": ["바다", "오름", "숲", "폭포", "박물관", "체험", "카페", "시장", "역사", "아이와", "사진", "드라이브"],
  "areas": ["제주시", "서귀포시", "동부", "서부"],
  "categories": ["관광지", "문화시설", "축제", "레포츠", "쇼핑", "음식점"]
}
```

### GET /spots

쿼리(모두 선택):

| 이름 | 예 | 뜻 |
|---|---|---|
| `q` | `폭포` | 이름·한 줄 소개에서 찾기 |
| `theme` | `바다` | 테마 태그 하나 |
| `area` | `동부` | 지역 |
| `category` | `관광지` | 분류 |
| `indoor` | `true` / `false` | 실내 / 실외 |
| `page` | `1` | 쪽 번호(1부터) |
| `size` | `20` | 한 쪽 개수(1~50, 기본 20) |

응답:

```json
{ "items": [ Spot, ... ], "total": 42, "page": 1, "size": 20 }
```

### GET /weather

```json
{
  "rainy_today": true,
  "message": "오늘 제주는 비 소식이 있어요. 실내 코스를 추천해요.",
  "areas": [
    {
      "area": "제주시",
      "days": [
        { "date": "2026-12-01", "label": "비", "icon": "rain", "temp_min": 8.1, "temp_max": 12.4, "rain_prob": 80 }
      ]
    },
    { "area": "서귀포시", "days": [ ... ] }
  ]
}
```

- `icon`: `sun` · `cloud` · `rain` · `snow` · `fog`
- `days` 는 오늘부터 4일. 날씨 서비스가 응답하지 않으면 `503`.

### POST /agent/plan

요청:

```json
{ "message": "부모님과 2박 3일, 많이 걷지 않는 코스", "days": 2, "companions": "부모님", "start_date": "2026-12-01" }
```

- `message` 필수(1~500자). `days` 1~3(기본 2). `companions`, `start_date` 는 선택.

응답:

```json
{
  "mode": "ai",
  "answer": "짧은 설명 글",
  "itinerary": [ ... Itinerary ... ],
  "sources": [ Spot, ... ]
}
```

- `mode`: `ai`(AI 가 짠 일정) 또는 `rule`(AI 를 쓸 수 없을 때 규칙으로 짠 일정). 화면은 `rule` 일 때 "간단 추천" 표시를 붙입니다.
- `sources` 는 일정에 나온 관광지입니다. 일정의 `spot_id` 는 항상 `sources` 안에 있습니다.
- 하루 안의 항목은 오전 → 점심 → 오후 → 저녁 순으로 옵니다.
- 글에서 말한 관광지는 먼저 넣습니다(규칙 방식은 하루 3곳까지). 다 넣지 못하면 `answer` 에 넣지 못한 곳을 적어 줍니다.

### GET /me

```json
{ "id": "사용자 UUID", "email": "user@example.com" }
```

### 찜

- `GET /me/favorites` → `[ Spot, ... ]` (최근에 찜한 순)
- `POST /me/favorites` 요청 `{ "spot_id": 12 }` → `201` `{ "spot_id": 12 }` (이미 찜했어도 201, 없는 관광지면 404)
- `DELETE /me/favorites/12` → `204` (본문 없음)

### 저장한 일정

- `GET /me/trips` → `[ { "id": 3, "title": "부모님과 제주", "itinerary": [ ... ], "created_at": "2026-12-01T03:00:00+00:00" } ]`
- `POST /me/trips` 요청 `{ "title": "부모님과 제주", "itinerary": [ ... ] }` → `201` 저장된 일정
- `DELETE /me/trips/3` → `204` (내 일정이 아니면 404)


---

## 내 주제: 제주 특수선 장면 (이한길)

트윈쉽스가 설계하는 제주 특수선 4종을, 공공데이터의 실제 제주 어항 앞바다 20곳에 놓은 **학습용 장면**입니다.
배 그림 · 치수는 개념(가정)이며 트윈쉽스의 실제 설계가 아닙니다. 위 관광지(`spots`) 주소는 그대로 둡니다.

### Vessel (특수선)

```json
{
  "id": 1,
  "slug": "haenyeo_support",
  "name": "해녀작업지원선",
  "role": "해녀들을 태우고 작업 바다를 오가는 전기 배. 긴 지붕 그늘 아래에서 쉬고, 옆과 뒤 발판으로 바다에 드나든다.",
  "why": "제주 해녀는 2016년 4,011명에서 2025년 2,371명으로 ... (제주특별자치도_해녀인구현황)",
  "assumed_length_m": 12,
  "assumed_beam_m": 4,
  "image_url": "/images/vessels/haenyeo-support.svg",
  "image_credit": "직접 그린 개념 그림 (학습용, 저작권 걱정 없음)",
  "source_url": "https://www.twinships.co.kr/",
  "model_url": null
}
```

- `slug`: `haenyeo_support` · `floating_shelter` · `debris_drone` · `wind_ctv`
- `assumed_*` 는 개념 도면용 **가정 치수**입니다. 성능 수치(속도 · 정원)는 두지 않습니다.
- `image_url` 은 웹(`web/public`)에 있는 그림 경로입니다. `model_url`(3D 모델)은 아직 `null`.

### Scene (장면)

```json
{
  "id": 1,
  "vessel_id": 1,
  "title": "하도 앞바다 · 해녀작업지원선",
  "port_name": "하도항",
  "address": "제주특별자치도 구좌읍 하도리 1767-3",
  "area": "동부",
  "lat": 33.53252,
  "lng": 126.88495,
  "port_lat": 33.52744,
  "port_lng": 126.882803,
  "one_liner": "해녀 마을 하도 앞바다, 물때에 맞춰 ...",
  "image_url": "/images/vessels/haenyeo-support.svg",
  "image_credit": "직접 그린 개념 그림 (학습용, 저작권 걱정 없음)",
  "image_source_url": null,
  "data_source": "해양수산부_공동활용체계_어촌정주어항 (2023-11-19, 공간정보일련번호 105)"
}
```

- `lat`, `lng` 는 포구(`port_lat`, `port_lng`)에서 바다 쪽으로 약 600m 띄운 **가상 위치**입니다. 실제 어장 좌표가 아닙니다.
- `area`: 제주시 · 서귀포시 · 동부 · 서부

| 방법 | 주소 | 설명 |
|---|---|---|
| GET | `/vessels` | 특수선 4종 (`[ Vessel, ... ]`, id 순) |
| GET | `/vessels/{id}` | 특수선 하나 (없으면 404) |
| GET | `/scenes` | 장면 목록. 쿼리 `vessel`(slug, 선택) · `page`(1부터) · `size`(1~50, 기본 20) → `{ "items": [ Scene, ... ], "total": 20, "page": 1, "size": 20 }` |
| GET | `/scenes/{id}` | 장면 하나 + 그 배: `Scene` 에 `"vessel": Vessel` 이 붙어 옵니다 (없으면 404) |

### POST /chat — 배 설계 상담 챗봇 (Gemini)

우리 배 5척 · 개념 도면에 대해서만 답하는 챗봇입니다. 화면(웹 · 앱)은 Gemini 를 직접 부르지 않고 이 주소만 부릅니다.
Gemini 가 필요하면 서버의 **도구**를 불러 DB 의 배 자료 · 도면 용어집을 읽고, 그 내용만 근거로 답합니다(함수 호출).

요청

```json
{
  "messages": [
    { "role": "user", "text": "해녀작업지원선은 뭘 하는 배야?" }
  ],
  "vessel_slug": "haenyeo_support"
}
```

- `messages`: 지금까지의 대화(오래된 것부터). `role` 은 `user`(사람) · `model`(챗봇). 마지막은 `user` 여야 합니다.
  최대 20개, 한 메시지 최대 500자. 넘으면 422.
- `vessel_slug`(선택): 화면에서 지금 보고 있는 배. "이 배" 라고 물으면 이 배로 알아듣습니다.

응답 200

```json
{
  "reply": "해녀작업지원선은 해녀들을 태우고 작업 바다를 오가는 전기 배예요. ... (학습용 개념 모형이에요)",
  "tools": [{ "name": "get_vessel", "args": { "slug": "haenyeo_support" } }],
  "model": "gemini-3.5-flash-lite",
  "elapsed_ms": 2140
}
```

- `tools`: 챗봇이 답을 만들며 부른 도구(화면에 "배 자료를 확인했어요" 처럼 보여 줄 수 있음).
- 도구: `list_vessels`(배 5척 요약) · `get_vessel(slug)`(배 한 척) · `explain_term(term)`(도면 용어: GA, LOA, 흘수, 건현, GM 등).

오류

| 코드 | 언제 |
|---|---|
| 422 | 메시지 모양이 틀림(빈 대화, 마지막이 `user` 가 아님, 너무 김) |
| 503 | 서버에 `GEMINI_API_KEY` 가 없음 |
| 429 | 사용량 제한: 한 사람(IP)당 1분 6번, 서버 전체 하루 200번(Gemini 무료 한도 안에서). `detail` 에 안내 문구 |
| 502 | Gemini 가 답하지 못함(시간 초과 · 사용량 초과 등). `detail` 에 까닭 |

- 로그인 · 본인 키 입력은 두지 않습니다(학습용 서비스라 무료 한도 안의 간단한 제한으로 충분하다고 봄). 횟수는 서버 메모리에 세어 서버가 다시 켜지면 0 부터.
