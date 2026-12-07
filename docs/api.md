# API 명세 — 제주 한 바퀴

웹(Next.js)과 앱(Flutter)이 함께 쓰는 약속입니다. 서버(FastAPI)는 이 문서대로 응답합니다.

- 로컬 주소: `http://localhost:8000` (안드로이드 에뮬레이터에서는 `http://10.0.2.2:8000`)
- 직접 눌러 보기: `http://localhost:8000/docs` (내 컴퓨터 서버에서만. 운영 서버는 `/docs` · `/openapi.json` 을 닫습니다 — [보안 점검](security.md))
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
| GET | `/vessels` | 쇼룸의 배 (`[ Vessel, ... ]`, id 순). 관리자가 숨긴 배는 빠집니다. 쇼룸이 한 번에 모두 그려야 하고 5척뿐이라 나누지 않습니다 |
| GET | `/vessels/{id}` 숨김 | 숨긴 배는 없는 배처럼 404 |
| GET | `/vessels/{id}` | 특수선 하나 (없으면 404) |
| GET | `/scenes` | 장면 목록(커서로 나눠 받기, 아래). 쿼리 `vessel`(slug, 선택) · `size`(1~50, 기본 20) · `cursor` → `{ "items": [ Scene, ... ], "next_cursor": 20, "total": 20 }` |
| GET | `/scenes/{id}` | 장면 하나 + 그 배: `Scene` 에 `"vessel": Vessel` 이 붙어 옵니다 (없으면 404) |

## 목록을 나눠 받기 — 커서 페이징 (12-07)

내 주제의 목록 주소(`/now`, `/scenes`, `/admin/now`, `/admin/vessels`)는 같은 약속을 씁니다. (강사 샘플 step-7 과 같은 모양)

| 쿼리 | 뜻 |
|---|---|
| `size` | 한 번에 받을 개수(1~50, 기본 20). 51 이상이면 `422` |
| `cursor` | 앞 응답의 `next_cursor`. 처음에는 보내지 않습니다 |

```
GET /admin/now?size=20              → { "items": [1번 ~ 20번], "next_cursor": 20, "total": 46 }
GET /admin/now?size=20&cursor=20    → { "items": [21번 ~ 40번], "next_cursor": 40, "total": null }
GET /admin/now?size=20&cursor=40    → { "items": [41번 ~ 46번], "next_cursor": null, "total": null }
```

- 커서는 "마지막으로 받은 줄의 번호(id)"입니다. 다음 묶음은 "그 번호보다 큰 것부터 번호 순"으로 찾습니다. 화면은 뜻을 풀지 말고 받은 값을 그대로 돌려보냅니다.
- `next_cursor` 가 `null` 이면 끝입니다. 화면은 "더 보기" 단추를 숨깁니다.
- 검색어 · 필터(`q`, `hidden`, `year`, `vessel`)는 이어지는 요청에도 똑같이 붙입니다. 바뀌면 받은 목록과 커서를 버리고 처음부터 받습니다.
- `total`(조건에 맞는 전체 개수)은 첫 묶음에서만 옵니다. 이어지는 묶음에서는 `null` 이니 첫 값을 기억해 둡니다.
- 쪽 번호(`page=3`)를 쓰지 않는 까닭: "앞의 40개를 건너뛰고" 찾으므로 뒤로 갈수록 느리고, 보는 사이에 줄이 더해지거나 숨겨지면 같은 줄이 두 번 나오거나 빠집니다. 커서는 "20번 다음부터"라 그런 일이 없습니다.

## 트윈쉽스 소식 카드 (12-07, 관리자가 고침)

홈의 "트윈쉽스는 지금" 카드입니다. 전에는 웹 · 앱 코드에 적어 두었는데, 넘겨받은 사람이 개발자 없이 고치도록 DB(`now_items` 표)로 옮겼습니다.

### NowItem

```json
{
  "id": 4,
  "year": "2026",
  "tag": "SPECIAL VESSEL",
  "title": "특수선 · 방산 수주",
  "body": "해녀지원선과 방위사업처럼 난도 높은 특수선을 기획하고 설계해요.",
  "link": { "href": "https://www.energydaily.co.kr/news/articleView.html?idxno=146131", "kind": "news", "label": "에너지데일리 · 해녀선 전기선박 인터뷰 (2024-05-03)" },
  "video": null
}
```

- `link.kind`: `news`(트윈쉽스가 직접 나오는 기사) · `official`(공식 홈페이지) · `video`(공식 유튜브). `video` 는 카드 안의 두 번째 단추로, 없으면 `null`.
- 주소(`href`)는 모두 `https://` 로 시작합니다.

### GET /now

`{ "items": [ NowItem, ... ], "next_cursor": null, "total": 6 }` — 번호 순, 숨긴 카드는 빠집니다. 쿼리 `year`(선택, 예 `2026`) · `size` · `cursor`.
화면은 받은 카드를 `year` 로 묶어 해마다 보여 줍니다. 서버에 닿지 못하면 코드에 남겨 둔 처음 카드 6장으로 보여 줍니다.

## 관리자 주소 (12-07)

넘겨받은 사람(관리자)이 배 정보와 소식 카드를 직접 고치는 주소입니다. 화면은 웹 `/admin` 입니다. 사용법은 [관리자 사용법](admin-guide.md).

- 모든 관리자 주소는 머리글 `X-Admin-Token: <관리자 암호>` 가 있어야 합니다. 암호는 서버 환경 변수 `ADMIN_TOKEN`(12자 이상)에만 둡니다.
  - 서버에 `ADMIN_TOKEN` 이 없거나 12자보다 짧으면 `503` — 관리자 모드가 꺼진 상태입니다.
  - 암호가 없거나 틀리면 `403`. **화면에서 메뉴를 숨기는 것만으로는 막히지 않으므로 서버가 막습니다.**
  - 한 사람(IP)이 10분에 10번 틀리면 `429`(암호 맞히기 막기).
  - 우리 서비스에는 로그인이 없어 강사 샘플의 `ADMIN_EMAILS`(로그인한 이메일) 대신 암호를 씁니다. 로그인을 붙이면 그 방식으로 바꿀 수 있습니다.
- 지우는 주소는 없습니다. **숨김**으로 대신합니다(`{ "hidden": true }`, 되돌리기는 `false`). 숨긴 것은 일반 주소(`/vessels`, `/now`, 챗봇)에서 빠지고 관리자 목록에서만 보입니다.

| 방법 | 주소 | 설명 |
|---|---|---|
| GET | `/admin/check` | 암호 확인 → `{ "ok": true }` |
| GET | `/admin/vessels` | 배 목록(숨긴 배 포함). 쿼리 `q`(이름 · 하는 일 · 까닭 일부) · `hidden`(`true`/`false`, 선택) · `size` · `cursor` → `{ "items": [ AdminVessel ], "next_cursor", "total" }` |
| PATCH | `/admin/vessels/{id}` | 보낸 칸만 고침 → AdminVessel. 칸: `name`(1~30자) · `role`(1~300자) · `why`(1~400자) · `assumed_length_m`(3~120) · `assumed_beam_m`(1~40) · `image_credit`(200자까지) · `source_url`(`https://`) · `hidden` |
| GET | `/admin/now` | 소식 카드 목록(숨긴 카드 포함). 쿼리 `q`(꼬리표 · 제목 · 글 일부) · `hidden` · `year` · `size` · `cursor` |
| POST | `/admin/now` | 소식 카드 추가 → `201` AdminNowItem. 필수: `year`(2020~2039) · `tag`(1~20자) · `title`(1~40자) · `body`(1~200자) · `link`. 선택: `video`(`kind` 는 `video`) · `hidden` |
| PATCH | `/admin/now/{id}` | 보낸 칸만 고침 → AdminNowItem. `video: null` 을 보내면 영상 단추를 뺍니다 |
| GET | `/admin/log` | 변경 기록, 최근 것부터 → `{ items: AdminLogItem[], next_cursor, total }`. `size` · `cursor`(이 번호보다 앞) |
| POST | `/admin/ai` | AI 에게 시키기(아래) |

- AdminVessel = Vessel + `hidden` · `updated_at`. AdminNowItem = NowItem + `hidden` · `updated_at`.
- AdminLogItem = `{ id, at, action: "create"|"update", target: "vessel"|"now", target_id, summary, who }`. 저장이 성공할 때마다 서버가 한 줄 남깁니다. `summary` 는 이름 + 바꾼 칸 이름(긴 글은 적지 않음), `who` 는 요청한 곳의 IP. 고치거나 지우는 주소는 없습니다. 기록 표(`005_admin_log.sql`)가 없으면 저장은 그대로 되고 `/admin/log` 만 `503`.
- 배는 **추가하지 않습니다.** 새 배는 3D 모형 · 도면 7장을 그리는 코드가 함께 있어야 해서 개발자의 일입니다.
- 보이는 배가 하나뿐일 때 그 배를 숨기려 하면 `400`(쇼룸이 비지 않게).
- 칸 글자는 앞뒤 빈칸을 지우고 셉니다(빈칸만 있는 제목은 `422`). 보낸 칸이 없으면 `400`, 없는 번호면 `404`.

### POST /admin/ai — AI 에게 시키기 (Gemini)

관리자가 말로 시키면 AI 가 **바꿀 내용을 제안**만 합니다. 저장은 관리자가 화면에서 제안을 보고 "적용"을 눌러 위의 `POST` · `PATCH` 주소로 합니다(같은 검사를 거침).

요청 `{ "instruction": "아래 기사를 2026 소식 카드로 정리해서 추가해 줘. https://... (기사 본문 붙여 넣기)" }` (1~4000자)

응답 200

```json
{
  "summary": "기사 내용을 2026 카드 한 장으로 정리했어요.",
  "actions": [
    { "op": "create_now", "target_id": null, "data": { "year": "2026", "tag": "JEJU", "title": "...", "body": "...", "link": { "href": "https://...", "kind": "news", "label": "..." }, "video": null }, "before": null },
    { "op": "update_vessel", "target_id": 1, "data": { "role": "..." }, "before": { "role": "지금 글" } }
  ],
  "dropped": ["링크 주소가 시킨 글과 지금 자료에 없어 뺐어요: https://..."],
  "model": "gemini-3.5-flash-lite",
  "elapsed_ms": 2100
}
```

- `op`: `create_now`(카드 추가) · `update_now`(카드 고치기 · 숨기기) · `update_vessel`(배 고치기 · 숨기기). 한 번에 10개까지.
- 서버는 AI 의 제안도 사람 입력과 같은 규칙으로 검사하고, 틀린 제안은 `dropped` 에 까닭을 적고 뺍니다. **링크 주소는 관리자가 쓴 글이나 지금 자료에 있는 것만** 받습니다(AI 가 지어낸 주소를 막음).
- 오류: `503`(서버에 `GEMINI_API_KEY` 없음) · `502`(Gemini 가 답하지 못함) · `429`(한 사람 1분 5번 · 하루 100번).

## 챗봇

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

- 로그인 · 본인 키 입력은 두지 않습니다(학습용 서비스라 무료 한도 안의 간단한 제한으로 충분하다고 봄). 횟수는 DB(`rate_counts`, `006_rate_counts.sql`)에 세어 서버 조각이 여러 개여도 같은 숫자를 봅니다(분 칸은 시계의 분 단위). DB 에 세지 못할 때만 서버 메모리에 셉니다.
