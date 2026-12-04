# 제출물 폴더

최종 발표 때 내는 묶음을 이곳에 모읍니다. 파일이 생기면 아래 이름으로 넣고, 루트 [README](../README.md)의 표에서 ⏳ 를 ✅ 로 바꿉니다.

| 파일 | 무엇 | 상태 |
|---|---|---|
| `qr_web.png` | 배포 웹 주소(<https://jeju-hanbakwi-aszxazs.vercel.app>) QR 코드 | ✅ 12-04 |
| `jeju_vessel_portfolio.pptx` | 포트폴리오 PPT — 중간 발표 14장(소개 · 배 5척 · 구조 · 웹 4장 · 챗봇 · 앱 2장 · 확인 방법 · 다음 단계). 배포 웹 · 에뮬레이터 실제 화면 캡처 | ✅ 12-04 (최종 발표 때 고쳐 씀) |
| `jeju_vessel_portfolio.pdf` | 같은 PPT 를 PDF 로 (GitHub 에서 바로 보기) | ✅ 12-04 |
| `jeju_vessel_intro.mp4` | 기능 소개 영상(쇼룸 → 3D · 도면 → 챗봇 → 앱) | ⏳ 최종 발표 전에 만듦 |

- 큰 파일(영상 수십 MB 이상)은 GitHub 에 그대로 올리면 저장소가 무거워집니다. 50MB 가 넘으면 구글 드라이브 · 유튜브(일부 공개)에 올리고 README 에는 링크만 둡니다.
- QR 코드를 다시 만들 때(주소가 바뀌었을 때): `python -m pip install segno` 후 `python -c "import segno; segno.make('새 주소', error='m').save('portfolio/qr_web.png', scale=12, border=3, dark='#07171D')"`
