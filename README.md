# 트윈쉽스 제주 선박 3D 쇼룸

> 제주 바다에 필요한 **특수선 다섯 척을 3D 로 둘러보고, 누르면 도면 7장을 펼쳐 보는** 학습용 쇼룸 (웹 · 앱 · 서버 · AI 챗봇)

**🔗 바로 보기** [웹 jeju-hanbakwi-aszxazs.vercel.app](https://jeju-hanbakwi-aszxazs.vercel.app) · [시연 영상 (2분 53초)](https://github.com/aszxazs-a11y/jeju-hanbakwi/raw/my-jeju/portfolio/jeju_vessel_intro.mp4) · [화면 사진](portfolio/screens) · 만든 사람 이한길

트윈쉽스 기업 과제(2026 제주대 콘텐츠AI 부트캠프)를 바탕으로 만든 **개념 모형**입니다. 배 그림 · 도면 · 치수는 모두 가정이며, 트윈쉽스의 실제 설계나 공식 서비스가 아닙니다.

<a href="https://github.com/aszxazs-a11y/jeju-hanbakwi/raw/my-jeju/portfolio/jeju_vessel_intro.mp4"><img src="portfolio/preview.gif" alt="20초 미리보기: 배 돌려 보기 → 내부 구조 → 도면 → 요트 꾸미기. 누르면 2분 53초 전체 영상" width="100%"></a>

<sub>▲ 20초 미리보기 — 누르면 전체 시연 영상(2분 53초, mp4)을 받습니다.</sub>

## 목차

1. [한눈에 보기](#1-한눈에-보기)
2. [바로 보기 — 배포 주소 · 영상 · 제출물](#2-바로-보기--배포-주소--영상--제출물)
3. [무엇을 할 수 있나](#3-무엇을-할-수-있나)
4. [구조와 쓴 기술](#4-구조와-쓴-기술)
5. [내가 정하고 확인한 것 · AI 와 나눈 일](#5-내가-정하고-확인한-것--ai-와-나눈-일)
6. [막혔던 것과 해결한 방법](#6-막혔던-것과-해결한-방법)
7. [어떻게 확인했나](#7-어떻게-확인했나)
8. [빠른 시작 — 내 컴퓨터에서 켜기](#8-빠른-시작--내-컴퓨터에서-켜기)
9. [문서](#9-문서)
10. [지키는 규칙](#10-지키는-규칙)

## 1. 한눈에 보기

<img src="portfolio/screens/web-01-showroom.jpg" alt="웹 첫 화면: 바다 위 해상풍력 인력이송선 3D 모형과 설명판" width="100%">

트윈쉽스는 **배를 설계하는 회사**입니다. 그래서 겉으로는 "제주 바다 위의 배"를 보여 주고, 누르면 **도면(설계)으로 뒤집히는** 화면을 만들었습니다.

| 배 | 하는 일 |
|---|---|
| 해녀작업지원선 | 해녀를 태우고 작업 바다를 오가는 전기 배 |
| 해상 부유 쉼터 | 바다 위에서 쉬어 가는 떠 있는 쉼터 |
| 부유물 수거 무인선 | 바다에 뜬 쓰레기를 거두는 무인선 |
| 해상풍력 인력이송선 | 풍력 발전기까지 작업자를 실어 나르는 쌍동선 |
| 전기추진 레저선 | 제주 연안을 조용히 둘러보는 전기 보트 |

| 도면 7장 (일반배치도) | 챗봇 '배 설계 도우미' |
|---|---|
| <img src="portfolio/screens/web-03-blueprint-ga.jpg" alt="해상풍력 인력이송선 일반배치도: 측면도 · 정면도 · 갑판 평면도 · 내부 측면도 · 요목표 · 표제란"> | <img src="portfolio/screens/web-06-chatbot.jpg" alt="챗봇이 서버의 배 자료를 찾아 해녀작업지원선이 하는 일을 답하는 화면"> |

| 앱: 쇼룸 | 앱: 3D · 도면 | 앱: 요트 주문제작 |
|---|---|---|
| <img src="portfolio/screens/app-01-showroom.jpg" alt="앱 쇼룸 탭: 배 카드와 하단 탭 세 칸" width="240"> | <img src="portfolio/screens/app-03-3d-webview.jpg" alt="앱 안에서 해녀작업지원선 3D 와 도면 미리보기" width="240"> | <img src="portfolio/screens/app-05-yacht-3d.jpg" alt="앱 안에서 요트를 3D 로 꾸미는 화면" width="240"> |

<details>
<summary>화면 사진 더 보기 (내부 구조 · 복원정 곡선 · 안전 배치도 · 요트 · 휴대폰)</summary>

| | |
|---|---|
| <img src="portfolio/screens/web-02-inside.jpg" alt="내부 구조 보기: 선체를 잘라 장비 위치를 이름표로"> | <img src="portfolio/screens/web-04-blueprint-gz.jpg" alt="정수력 곡선과 복원정(GZ) 곡선 도면"> |
| 내부 구조 보기 | 정수력 곡선 · 복원정(GZ) 곡선 |
| <img src="portfolio/screens/web-05-blueprint-safety.jpg" alt="안전 배치도: 구명 · 소방 · 항해등 기호"> | <img src="portfolio/screens/web-07-yacht.jpg" alt="요트 주문제작: 유리 스카이 라운지 · 딥 네이비 선체"> |
| 안전 배치도 | 요트 주문제작 |
| <img src="portfolio/screens/web-08-yacht-plan.jpg" alt="요트 층별 배치도"> | <img src="portfolio/screens/web-09-mobile.jpg" alt="휴대폰 크기 웹 화면" width="300"> |
| 요트 층별 배치도 | 휴대폰 웹 |

</details>

## 2. 바로 보기 — 배포 주소 · 영상 · 제출물

| 무엇 | 어디 | 상태 |
|---|---|---|
| 웹 (Vercel) | <https://jeju-hanbakwi-aszxazs.vercel.app> · 요트 <https://jeju-hanbakwi-aszxazs.vercel.app/yacht> | ✅ |
| 서버 (Vercel) | <https://jeju-hanbakwi-api-mocha.vercel.app/vessels> (주소 목록 `/docs` 는 보안상 운영에서 닫음 · 내 컴퓨터에서는 열림) | ✅ |
| 시연 영상 | [jeju_vessel_intro.mp4 받기](https://github.com/aszxazs-a11y/jeju-hanbakwi/raw/my-jeju/portfolio/jeju_vessel_intro.mp4) (GitHub 는 이 크기의 영상을 페이지에서 재생하지 않아 내려받아 봅니다 · 맨 위 GIF 는 20초 미리보기) — 웹(쇼룸 → 내부 구조 → 도면 7장 → 챗봇 → 요트) + 앱(에뮬레이터), 자막 포함 | ✅ 12-08 |
| 화면 사진 | [portfolio/screens/](portfolio/screens) — 웹 9장 · 앱 5장 | ✅ 12-08 |
| QR 코드 | [portfolio/qr_web.png](portfolio/qr_web.png) | ✅ |
| 포트폴리오 PPT | 중간 발표 [pptx](portfolio/jeju_vessel_portfolio.pptx) · [PDF](portfolio/jeju_vessel_portfolio.pdf) · 최종 발표본은 따로 준비 중 | ⏳ |
| 프로젝트 한 장 정리(노션용) | [portfolio/notion.md](portfolio/notion.md) | ✅ 초안 |

<img src="portfolio/qr_web.png" alt="배포 웹으로 가는 QR 코드" width="150">

## 3. 무엇을 할 수 있나

| 기능 | 웹 | 앱 |
|---|---|---|
| **3D 쇼룸**: 바다 위 배 5척을 돌려 보고 고르기, 내부 구조 보기 | ✅ | ✅ (웹 화면을 앱 안에) |
| **도면 7장**: 일반배치도 · 갑판별 평면도 · 선도 · 정수력 곡선과 복원정(GZ) · 탱크 · 구획 · 안전 배치도 · 추진 · 전기 계통도 | ✅ | ✅ (웹 화면을 앱 안에) |
| 배 상세: 하는 일 · 필요한 까닭 · 개념 치수 | ✅ | ✅ |
| **요트 주문제작**: 쌍동선 · 단동선 샘플의 배치 · 색을 골라 3D 와 층별 배치도로 보고, 고른 사양을 복사해 공식 문의로 | ✅ | ✅ (웹 화면을 앱 안에) |
| 트윈쉽스 지금: 2025 → 2026 사업 방향 카드 · 기사 · 공식 영상 링크 | ✅ | ✅ |
| **챗봇 '배 설계 도우미'**: 서버의 배 자료 · 도면 용어집을 찾아 답함, 처음 쓸 때 개인정보 동의, 웹은 끌어서 옮김 | ✅ | ✅ |
| **관리자 모드** `/admin`: 소식 카드 · 배 정보 고치기 · 숨기기, 검색 · 더 보기, 변경 기록 | ✅ | 고친 내용이 앱에 보임 |
| **AI 에게 시키기**: 말로 시키면 Gemini 가 바꿀 내용을 제안 → 사람이 보고 적용 | ✅ | - |
| 서버가 꺼져도 임시 데이터로 화면 유지 | ✅ | ✅ |

## 4. 구조와 쓴 기술

```
[web  Next.js · three.js] ─┐                     ┌─ Supabase (PostgreSQL — 배 · 소식 카드 · 변경 기록 · 사용량 셈)
                           ├─→ [api  FastAPI] ───┤
[app  Flutter (안드로이드)] ─┘                     └─ Google Gemini (챗봇 · 관리자 AI 제안)
   └ 3D · 도면 · 요트는 웹 화면(/embed/…)을 앱 안에 띄움 — 한 번만 만들고 함께 씀
```

| 부분 | 기술 | 한 일 |
|---|---|---|
| 웹 | Next.js 16 · React 19 · TypeScript · Tailwind CSS 4 · three.js | 3D 쇼룸, 도면 7장(SVG 로 직접 그림), 요트 꾸미기, 챗봇 창, 관리자 화면 |
| 앱 | Flutter (Dart) · webview_flutter | 배 카드 · 상세 · 소식 · 챗봇은 앱으로, 3D · 도면 · 요트는 웹 화면을 웹뷰로 |
| 서버 | FastAPI (Python 3.12) · httpx | 주소(라우터) → 일(서비스) → DB(repo) 세 층, 관리자 암호 · 사용량 제한 |
| DB | Supabase (PostgreSQL) | 배 · 소식 카드 · 관리자 변경 기록 · 사용량 셈, 행 수준 보안(RLS) |
| AI | Google Gemini (함수 호출) | 챗봇은 도구 3개(배 목록 · 배 자료 · 용어 설명)로 찾은 자료만 근거로 답함 |
| 3D 모형 | Blender (Python 스크립트로 모형 생성) → glb (Draco 압축) | 쇼룸 5척 + 요트 쌍동선 1척(요트 단동선은 레저선 모형을 함께 씀) |
| 배포 | Vercel (웹 · 서버 각각) | `my-jeju` 브랜치에 올리면 자동 배포 |
| 확인 | pytest · Vitest · flutter test · Playwright · 안드로이드 에뮬레이터 | 아래 [7](#7-어떻게-확인했나) |

| 폴더 | 내용 |
|---|---|
| `web/` | 웹 화면 |
| `app/` | 앱 화면 (Flutter — 안드로이드) |
| `api/` | 서버 · 테스트 |
| `supabase/` | DB 표 정의(`migrations/001~006`) · 배 5척 시드 |
| `tools/` | 배 3D 모형을 만드는 블렌더 스크립트 |
| `scripts/` | 설치 · 켜기 · 끄기 · 앱 실행 명령 |
| `portfolio/` | 제출물 (영상 · 화면 사진 · QR · PPT · 노션 초안) |
| `docs/` | 문서 (아래 [9](#9-문서)) |

## 5. 내가 정하고 확인한 것 · AI 와 나눈 일

코드 대부분은 AI 코딩 도구(Claude Code)에 시켜서 썼습니다. 저는 **무엇을 만들지 정하고, 화면을 보고 고칠 점을 짚고, 결과를 확인하는** 일을 맡았습니다.

| 내가 정하고 확인한 것 | AI 가 한 것 |
|---|---|
| **주제**: 과제 원래 주제(제주 해안 관광)에서, 회사의 본업이 "설계"라는 점을 보고 "바다 위 배 → 누르면 도면"으로 정함 | 트윈쉽스 홈페이지 · 기사 · 공개 자료 조사와 요약 |
| **방향 바꾸기(12-01)**: 제주 전체 지도에 배를 흩어 놓는 대신, 배를 가까이서 보는 **3D 쇼룸**으로 | 화면 · 서버 · DB 코드, 테스트 작성 |
| **쇼룸 기준**: 배가 주인공 · 눈부신 반사 빼기 · 녹물 같은 낡은 느낌 말고 프라모델처럼 깔끔하게 · 렉 걸리면 안 됨 | 블렌더 스크립트로 배 6척(쇼룸 5척 + 요트 쌍동선) 모형 생성 · 가볍게 압축 |
| **기능 고르기**: 내부 구조 보기, 도면 바로 보기, 챗봇은 로그인 없이 간단한 사용량 제한, 요트 주문제작, 관리자 모드 | 도면 7장 계산(정수력 · 복원정 · 구획 · 안전 기호 배치) |
| **빼기**: 해녀 숫자 구역, 바다 장면 목록, 앱 스토어 등록(이번에는 넘어감) | 보안 점검(OWASP) 항목별 확인과 고침 |
| **점검 요청**: "현업 종사자 눈높이로 다시 보기", "OWASP 보안 점검", "웹 · 앱이 맞는지" | 자동 화면 점검(도면 잘림 · 콘솔 오류), 문서 초안 |
| **직접 한 것**: 배포 사이트 · 에뮬레이터에서 눈으로 확인, Vercel 에 비밀 값(관리자 암호 등) 등록, 운영 DB 에 SQL 실행 | |

AI 가 쓴 숫자를 그대로 믿지 않도록 **배 치수는 모두 "가정"으로 표시**하고, 속도 · 정원 같은 성능 숫자는 넣지 않았습니다. 챗봇도 서버의 자료에 없는 숫자는 말하지 않게 했습니다.

## 6. 막혔던 것과 해결한 방법

| 막힌 것 | 까닭 | 해결 |
|---|---|---|
| 도면 창의 한 시트가 계속 떨림 | 화면 배율 80% 에서 틀 크기가 반올림되어 스크롤 막대가 생겼다 사라지기를 되풀이 | 크기를 내림하고, 크기가 같으면 다시 그리지 않음 |
| 3D 위에서 휠을 굴리면 페이지가 안 내려감 | 3D 조작기가 휠을 가져감 | 그냥 휠은 페이지로, Ctrl + 휠 · 두 손가락만 확대 |
| 앱에서 3D · 도면을 다시 만들어야 하나 | three.js 화면을 Flutter 로 옮기면 두 벌을 관리해야 함 | 웹의 `/embed/…` 화면을 앱 웹뷰로 띄움. 웹뷰 안에서는 우리 사이트만 열고 다른 링크는 바깥 브라우저로 |
| 서버가 처음 깨어날 때 수십 초 빈 화면 | 서버리스(Vercel) 첫 실행 지연 | 앱 · 웹에 넣은 임시 데이터로 먼저 보여 주고, 서버 응답이 오면 바꿈(어느 쪽인지 화면에 표시) |
| 챗봇이 그럴듯한 숫자를 지어낼 위험 | AI 는 모르는 것도 답하려 함 | 도구 3개로 DB 의 배 자료 · 용어집만 찾게 하고, 찾은 근거를 답 위에 이름표로 보여 줌 |
| 사용량 제한이 느슨함 | Vercel 은 서버 조각이 여러 개라, 메모리에 세면 조각마다 따로 셈 | DB 함수로 한 번에 셈(IP 는 해시로만 적고 이틀 뒤 지움). DB 가 안 되면 메모리로 돌아가 서비스는 계속 |
| 운영 서버에 관리자 주소 목록이 공개돼 있었음 | FastAPI 기본 설정(`/docs`) | 운영에서 닫고 OWASP Top 10 · Mobile Top 10 기준으로 점검([보안 점검](docs/security.md)) |
| 웹폰트를 받아 놓고 쓰지 않음 | 글꼴 이름이 달랐음(`Pretendard` ↔ `Pretendard Variable`) | 이름을 맞춤 |
| 쌍동선 내부 보기에서 장비가 허공에 떠 보임 | 선체 전체를 반투명하게만 함 | 카메라 쪽 선체만 잘라서 장비가 선체 안에 있는 게 보이게 함 |

## 7. 어떻게 확인했나

- **자동 테스트**: 서버 `pytest` 90개 · 웹 `Vitest` 245개 · 앱 `flutter test` 216개, 모두 통과 (12-07). 계산(도면 · 복원성 · 요트 배치)은 화면 없이 순수 함수로 테스트.
- **화면 확인**: 기능마다 내 컴퓨터에서 켜서 화면을 보고, 배포 뒤 배포 주소로 다시 확인. 도면은 21장(배 3척 × 7장)을 자동으로 열어 글자가 틀 밖으로 잘리는지 셈.
- **앱**: 안드로이드 에뮬레이터에서 탭 · 3D 웹뷰 · 바깥 링크가 브라우저로 넘어가는지 확인.
- **보안**: OWASP 점검, `npm audit` · `pip-audit` 0건, 저장소 전체 기록에서 키 · 토큰 모양 검색 0건.
- 무엇을 확인했고 무엇이 남았는지는 [체크리스트](docs/CHECKLIST.md)에 날짜별로 적었습니다(확인 못 한 것은 ⏳).

## 8. 빠른 시작 — 내 컴퓨터에서 켜기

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

## 9. 문서

| 문서 | 내용 |
|---|---|
| [시작하는 방법](docs/start.md) | 배포본 보기, 준비물, 설치 · 켜기 · 끄기, 앱(에뮬레이터 · APK), 검사, 다시 올리기, 막힐 때 |
| [관리자 사용법](docs/admin-guide.md) | 넘겨받은 분께 주는 한 장: 들어가기 · 소식 카드 · 배 · AI 에게 시키기 · 막힐 때 · 암호 바꾸기 |
| [개인정보 처리방침](docs/privacy.md) | 챗봇 수집 · 이용 동의서, 동의 절차(웹 · 앱), 국외 이전(Gemini) |
| [보안 점검](docs/security.md) | OWASP 기준 웹 · 서버 · 앱 점검 결과, 고친 것과 남은 위험 |
| [기획](docs/PLAN.md) | 주제를 고른 까닭과 범위 |
| [배 생김새 조사](docs/vessel-research.md) · [도면 조사](docs/drawing-research.md) | 배 5척 구성 · 현업 도면은 무엇을 그리나 |
| [구조와 설계](docs/architecture.md) | 층 나누기, 자료가 흐르는 길, 테스트 전략 |
| [API 명세](docs/api.md) | 서버 주소와 응답 모양 (웹 · 앱이 함께 쓰는 약속) |
| [화면 · 디자인 기준](docs/design.md) | 디자인 토큰(웹 · 앱 같은 값), 화면 구성 |
| [배포 안내](docs/deploy.md) | Supabase + Vercel 무료 등급에 올리는 순서 |
| [운영과 수정](docs/operations.md) | 올린 뒤 살펴보기, "이걸 바꾸려면 어디를" |
| [스토어 배포](docs/store-release.md) | 구글 플레이 · 앱 스토어 조건, 서명 키, AAB |
| [체크리스트](docs/CHECKLIST.md) | 무엇을 확인했고 무엇이 남았는지 |
| [발표 준비](portfolio/presentation-notes.md) | 시연 순서, 안 될 때 대비, 예상 질문과 답 |

## 10. 지키는 규칙

1. 화면(web, app)은 DB · AI 를 직접 부르지 않고 **반드시 서버(api)를 거칩니다.**
2. **비밀 키는 `api/.env` 에만** 둡니다(배포 서버는 Vercel 환경 변수). `.env` · `env.json` · `key.properties` 는 git 에 올라가지 않습니다.
3. 모든 화면에 **"학습용 개념 모형 · 실제 설계 아님"** 을 표시합니다. 배 치수는 모두 가정값입니다.
4. 챗봇은 **개인정보 동의를 받은 뒤에만** 질문을 보냅니다. 질문은 저장하지 않습니다.
5. 관리자 주소(`/admin/...`)는 **서버가 관리자 암호로 막습니다.** 지우기 대신 숨김을 쓰고, AI 는 제안만 하며 저장은 사람이 합니다.
6. 고친 뒤 서버 `pytest` · 웹 `lint · tsc · test · build` · 앱 `analyze · test` 를 통과하고 화면까지 확인한 뒤 커밋합니다.

쓰는 외부 서비스(모두 무료 등급): Supabase · Vercel · Google Gemini · 블렌더(3D 모형 제작)

> 이 저장소는 강사 샘플 [lsy3709/jeju-hanbakwi](https://github.com/lsy3709/jeju-hanbakwi)("제주 한 바퀴")에서 출발했습니다. 샘플의 관광지 화면 · 서버 주소(`/spots` 등)와 앱 샘플 코드(`app/lib/app.dart`)는 수업 기록으로 남아 있고, 배포 사이트에서는 숨겼습니다.
