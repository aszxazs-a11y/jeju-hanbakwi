# 트윈쉽스 제주 선박 3D 쇼룸

제주 바다에 필요한 **특수선 다섯 척을 3D 로 둘러보고, 누르면 도면 7장을 펼쳐 보는** 학습용 쇼룸입니다.
트윈쉽스 기업 과제(2026 제주대 콘텐츠AI 부트캠프)를 바탕으로 만든 **개념 모형**이며, 트윈쉽스의 실제 설계 · 공식 서비스가 아닙니다.

| 배 | 하는 일 |
|---|---|
| 해녀작업지원선 | 해녀를 태우고 작업 바다를 오가는 전기 배 |
| 해상 부유 쉼터 | 바다 위에서 쉬어 가는 떠 있는 쉼터 |
| 부유물 수거 무인선 | 바다에 뜬 쓰레기를 거두는 무인선 |
| 해상풍력 인력이송선 | 풍력 발전기까지 작업자를 실어 나르는 쌍동선 |
| 전기추진 레저선 | 제주 연안을 조용히 둘러보는 전기 보트 |

```
[web  Next.js · three.js] ─┐                     ┌─ Supabase (PostgreSQL — 배 5척 자료)
                           ├─→ [api  FastAPI] ───┤
[app  Flutter (안드로이드)] ─┘                     └─ Google Gemini (챗봇 '배 설계 도우미')
   └ 3D · 도면은 웹 화면(/embed/ship)을 앱 안에 띄움
```

## 제출물 — 배포 주소 · QR · 포트폴리오 · 영상

| 번호 | 무엇 | 어디 |
|---|---|---|
| 1 | Vercel 배포 주소 | 웹 <https://jeju-hanbakwi-aszxazs.vercel.app> · 서버 <https://jeju-hanbakwi-api-mocha.vercel.app/vessels> (주소 목록 화면 `/docs` 는 보안상 운영에서 닫음 · 내 컴퓨터에서는 열림) |
| 2 | 배포 주소 QR 코드 | [portfolio/qr_web.png](portfolio/qr_web.png) (아래 그림) |
| 3 | 포트폴리오 PPT (중간 발표, 14장) | [portfolio/jeju_vessel_portfolio.pptx](portfolio/jeju_vessel_portfolio.pptx) · 바로 보기 [PDF](portfolio/jeju_vessel_portfolio.pdf) |
| 4 | 기능 소개 영상 | ⏳ 최종 발표 전에 [portfolio/](portfolio/README.md) 에 넣음 |

<img src="portfolio/qr_web.png" alt="배포 웹으로 가는 QR 코드" width="180">

## 무엇을 할 수 있나

| 기능 | 웹 | 앱 |
|---|---|---|
| 3D 쇼룸: 바다 위 배 5척을 돌려 보고 고르기 | ✅ | ✅ (웹 화면을 앱 안에) |
| 도면 7장: 일반배치도(GA) · 선도 · 갑판별 평면도 · 정수력 곡선 · 탱크 구획 · 안전 배치도 · 계통도 | ✅ | ✅ (웹 화면을 앱 안에) |
| 배 카드 · 배 상세(하는 일 · 필요한 까닭 · 개념 치수) | ✅ | ✅ |
| 트윈쉽스 지금: 2025 → 2026 사업 방향 카드와 기사 · 공식 홈페이지 링크 | ✅ | ✅ |
| 챗봇 '배 설계 도우미': 배 자료 · 도면 용어를 찾아 답함 (처음 쓸 때 개인정보 동의, 웹은 동그라미 · 대화창을 끌어서 옮김) | ✅ | ✅ |
| 서버가 꺼져도 임시 데이터로 화면 유지 | ✅ | ✅ |
| **관리자 모드** `/admin`: 소식 카드 추가 · 고치기 · 숨기기, 배 정보 고치기 · 숨기기, 검색 · 더 보기(커서) | ✅ | 고친 내용이 앱에 보임 |
| **AI 에게 시키기**: 말로 시키면 Gemini 가 바꿀 내용을 제안 → 관리자가 보고 적용 | ✅ | - |

| 폴더 | 내용 |
|---|---|
| `web/` | 웹 화면 (Next.js, Tailwind, three.js) |
| `app/` | 앱 화면 (Flutter — 안드로이드) |
| `api/` | 서버 (FastAPI) · 테스트 |
| `supabase/` | DB 표 정의 · 배 5척 시드 (SQL) |
| `tools/` | 배 3D 모형을 만드는 블렌더 스크립트 |
| `scripts/` | 설치 · 켜기 · 끄기 · 앱 실행 명령 |
| `portfolio/` | 제출물 (QR · PPT · 영상) |
| `docs/` | 문서 (아래 표) |

## 빠른 시작 — 다시 열었을 때

자세한 설명은 [시작하는 방법](docs/start.md)에 있습니다. PowerShell 에서, 저장소 폴더에서:

```powershell
git checkout my-jeju
.\scripts\setup.cmd      # 처음 한 번: 서버 · 웹 · 앱 패키지 설치, api\.env 를 만들어 줌(값은 직접 채움)
.\scripts\start.cmd      # 켜기: 서버 http://localhost:8000/docs · 웹 http://localhost:3000
.\scripts\stop.cmd       # 끄기
.\scripts\app.cmd        # 앱: 에뮬레이터를 켜고 flutter run
```

준비물: Node.js 22 이상 · Python 3.12 이상 · (앱) Flutter 3.50 이상 · Android Studio · JDK 21.
`api\.env` 에 Supabase 주소 · 비밀 키와 Gemini 키를 넣어야 서버가 DB · 챗봇을 씁니다(비밀 값은 git 에 올라가지 않음).

## 문서

| 문서 | 내용 |
|---|---|
| [시작하는 방법](docs/start.md) | 배포본 보기, 준비물, 설치 · 켜기 · 끄기, 앱(에뮬레이터 · APK), 검사, 다시 올리기, 막힐 때 |
| [관리자 사용법](docs/admin-guide.md) | 넘겨받은 분께 주는 한 장: 들어가기 · 소식 카드 · 배 · AI 에게 시키기 · 막힐 때 · 암호 바꾸기 |
| [개인정보 처리방침](docs/privacy.md) | 챗봇 수집 · 이용 동의서, 동의 절차(웹 · 앱), 국외 이전(Gemini) |
| [보안 점검](docs/security.md) | OWASP 기준 웹 · 서버 · 앱 점검 결과, 고친 것과 남은 위험, 다시 점검하는 방법 |
| [스토어 배포](docs/store-release.md) | 구글 플레이 · 앱 스토어 조건(비용 · 테스트 · 심사), 서명 키, AAB, 데이터 보안 양식 |
| [기획](docs/PLAN.md) | 주제를 고른 까닭과 범위 |
| [배 생김새 조사](docs/vessel-research.md) · [도면 조사](docs/drawing-research.md) | 배 5척 구성 · 현업 도면은 무엇을 그리나 |
| [구조와 설계](docs/architecture.md) | 층 나누기, 자료가 흐르는 길, 테스트 전략 |
| [API 명세](docs/api.md) | 서버 주소와 응답 모양 (웹 · 앱이 함께 쓰는 약속) |
| [화면 · 디자인 기준](docs/design.md) | 디자인 토큰, 화면 구성 |
| [배포 안내](docs/deploy.md) | Supabase + Vercel 무료 등급에 올리는 순서 |
| [운영과 수정](docs/operations.md) | 올린 뒤 살펴보기, "이걸 바꾸려면 어디를" |
| [체크리스트](docs/CHECKLIST.md) | 무엇을 확인했고 무엇이 남았는지 |

## 지키는 규칙

1. 화면(web, app)은 DB · AI 를 직접 부르지 않고 **반드시 서버(api)를 거칩니다.**
2. **비밀 키는 `api/.env` 에만** 둡니다(배포 서버는 Vercel 환경 변수). `.env` · `env.json` · `key.properties` 는 git 에 올라가지 않습니다.
3. 모든 화면에 **"학습용 개념 모형 · 실제 설계 아님"** 을 표시합니다. 배 치수는 모두 가정값입니다.
4. 챗봇은 **개인정보 동의를 받은 뒤에만** 질문을 보냅니다. 질문은 저장하지 않습니다.
5. 관리자 주소(`/admin/...`)는 **서버가 관리자 암호(`ADMIN_TOKEN`)로 막습니다.** 지우기 대신 숨김을 쓰고, AI 는 제안만 하며 저장은 사람이 합니다.
6. 고친 뒤 서버 `pytest` · 웹 `lint · tsc · test · build` · 앱 `analyze · test` 를 통과하고 화면까지 확인한 뒤 커밋합니다.

## 쓰는 외부 서비스 (모두 무료 등급)

Supabase · Vercel · Google Gemini · 블렌더(3D 모형 제작)

> 이 저장소는 강사 샘플 [lsy3709/jeju-hanbakwi](https://github.com/lsy3709/jeju-hanbakwi)("제주 한 바퀴")에서 출발했습니다. 샘플의 관광지 화면 · 서버 주소(`/spots` 등)와 앱 샘플 코드(`app/lib/app.dart`)는 수업 기록으로 남아 있습니다.
