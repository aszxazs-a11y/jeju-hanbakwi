# 트윈쉽스 제주 선박 3D 쇼룸

> 제주 바다에 필요한 특수선 다섯 척을 3D 로 둘러보고, 누르면 도면 7장을 펼쳐 보는 학습용 쇼룸
> 2026 제주대 콘텐츠AI 부트캠프 · 트윈쉽스 기업 과제 · 개인 프로젝트 (2026-11-19 ~ 12-09)
> 학습용 개념 모형입니다. 트윈쉽스의 실제 설계나 공식 서비스가 아닙니다.

## 🔗 링크

- 웹 (배포): https://jeju-hanbakwi-aszxazs.vercel.app
- 요트 주문제작: https://jeju-hanbakwi-aszxazs.vercel.app/yacht
- GitHub: https://github.com/aszxazs-a11y/jeju-hanbakwi
- 시연 영상 (2분 40초): https://github.com/aszxazs-a11y/jeju-hanbakwi/raw/my-jeju/portfolio/jeju_vessel_intro.mp4  ← 노션에는 이 파일을 내려받아 페이지에 끌어다 놓으면 바로 재생됩니다
- 화면 사진: https://github.com/aszxazs-a11y/jeju-hanbakwi/tree/my-jeju/portfolio/screens

![20초 미리보기](https://raw.githubusercontent.com/aszxazs-a11y/jeju-hanbakwi/my-jeju/portfolio/preview.gif)

## 1. 왜 만들었나

- 과제는 "제주 해안 관광을 미리 보고 즐기기"였지만, 트윈쉽스 홈페이지를 읽어 보니 이 회사의 본업은 **배를 설계하는 일**이었다.
- 홈페이지에 소개된 제주 특수선(해녀작업지원선 · 해상 부유 쉼터 · 부유물 수거 무인선 · 해상풍력 인력이송선)은 아직 그림과 문장으로만 있었다.
- 그래서 **"바다 위의 배를 보여 주다가, 누르면 도면으로 뒤집히는"** 화면으로 회사의 본업을 한 번에 보여 주기로 했다.

## 2. 무엇을 만들었나

| 기능 | 내용 |
|---|---|
| 3D 쇼룸 | 바다 위 배 5척을 돌려 보고 고르기, 선체를 잘라 내부 장비 보기 |
| 도면 7장 | 일반배치도 · 갑판별 평면도 · 선도 · 정수력 곡선과 복원정(GZ) · 탱크 · 구획 · 안전 배치도 · 추진 · 전기 계통도 |
| 요트 주문제작 | 쌍동선 · 단동선 샘플의 배치 · 색을 골라 3D 와 층별 배치도로 보고, 고른 사양을 복사해 공식 문의로 |
| 챗봇 '배 설계 도우미' | 서버의 배 자료 · 도면 용어집을 찾아 답함, 처음 쓸 때 개인정보 동의 |
| 트윈쉽스 지금 | 2025 → 2026 사업 방향 카드 · 기사 · 공식 영상 링크 |
| 관리자 모드 | 소식 카드 · 배 정보 고치기 · 숨기기, 변경 기록, AI 가 제안하고 사람이 적용 |
| 앱 | 같은 기능을 안드로이드 앱으로 (3D · 도면 · 요트는 웹 화면을 앱 안에) |

![도면 7장 — 일반배치도](https://raw.githubusercontent.com/aszxazs-a11y/jeju-hanbakwi/my-jeju/portfolio/screens/web-03-blueprint-ga.jpg)

## 3. 어떻게 만들었나

```
[웹 Next.js · three.js] ─┐                  ┌─ Supabase (DB)
                         ├─→ [서버 FastAPI] ─┤
[앱 Flutter]            ─┘                  └─ Google Gemini (챗봇)
```

- 화면(웹 · 앱)은 DB 와 AI 를 직접 부르지 않고 꼭 서버를 거친다. 비밀 키는 서버에만 둔다.
- 배 3D 모형은 블렌더를 파이썬 스크립트로 움직여 만들었다. 도면은 같은 선체 치수로 계산해 SVG 로 그렸다.
- 앱은 3D · 도면을 다시 만들지 않고 웹 화면을 앱 안에 띄워, 한 번만 만들고 함께 쓴다.
- 코드는 AI 코딩 도구(Claude Code)에 시켜서 썼다. 나는 주제와 방향을 정하고, 화면을 보고 고칠 점을 짚고, 배포 사이트와 에뮬레이터에서 결과를 확인했다.

## 4. 결과

- 배포: 웹 · 서버 모두 Vercel 무료 등급, DB 는 Supabase 무료 등급
- 테스트: 서버 90개 · 웹 245개 · 앱 216개 통과
- 보안: OWASP Top 10 · Mobile Top 10 기준 점검, 키 · 토큰이 저장소에 올라가지 않았는지 전체 기록 검사
- 기록: 무엇을 확인했고 무엇이 남았는지 날짜별 체크리스트로 남김

| 앱: 쇼룸 | 앱: 3D · 도면 | 앱: 요트 |
|---|---|---|
| ![앱 쇼룸](https://raw.githubusercontent.com/aszxazs-a11y/jeju-hanbakwi/my-jeju/portfolio/screens/app-01-showroom.jpg) | ![앱 3D](https://raw.githubusercontent.com/aszxazs-a11y/jeju-hanbakwi/my-jeju/portfolio/screens/app-03-3d-webview.jpg) | ![앱 요트](https://raw.githubusercontent.com/aszxazs-a11y/jeju-hanbakwi/my-jeju/portfolio/screens/app-05-yacht-3d.jpg) |

## 5. 막혔던 것과 해결

- **도면 창이 계속 떨림** → 화면 배율 때문에 크기가 반올림돼 스크롤 막대가 생겼다 사라졌다. 크기를 내림하고 같으면 다시 그리지 않게 했다.
- **챗봇이 숫자를 지어낼 위험** → 서버의 배 자료 · 용어집만 찾게 하고, 찾은 근거를 답 위에 보여 줬다.
- **서버가 처음 깨어날 때 빈 화면** → 임시 데이터로 먼저 보여 주고 서버 응답이 오면 바꿨다.
- **사용량 제한이 서버 조각마다 따로 셈** → DB 함수 하나로 함께 세게 했다.

## 6. 배운 점 (초안 — 본인 말로 고쳐 주세요)

- AI 에게 코드를 맡겨도, **무엇을 만들지 · 무엇을 뺄지 · 다 됐는지**는 사람이 정하고 눈으로 확인해야 했다.
- 회사 홈페이지를 꼼꼼히 읽으니 과제 문장보다 **회사가 진짜 잘하는 것(설계)** 이 보였고, 그게 주제가 됐다.
- 실제 현업 사람이 보면 어디가 어색할지(폭 · 축척 · 구획 이름 · 안전 기호)를 물어보며 고친 것이 완성도를 가장 많이 올렸다.

## 7. 다음 계획 (초안)

- 실제 배를 계측한 3D 자료(회사의 Scan-to-3D)와 연결하면, 가정 치수 대신 실측 도면을 보여 줄 수 있다.
- 관리자를 사람별 계정으로 나누고, 요트 문의를 실제 상담 흐름과 이어 보기.
