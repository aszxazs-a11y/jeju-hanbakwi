# 제출물 폴더

최종 발표 때 내는 묶음입니다. 루트 [README](../README.md)의 "바로 보기" 표와 같은 내용입니다.

| 파일 | 무엇 | 상태 |
|---|---|---|
| `jeju_vessel_intro.mp4` | 시연 영상 2분 40초(자막, 6.7MB): 웹 쇼룸 → 내부 구조 → 도면 7장 → 챗봇 → 트윈쉽스 지금 → 전기 레저관광선 설계 기본안, 그다음 앱(에뮬레이터). 웹은 12-08 오후 최종 배포 주소로 다시 녹화, 앱은 오전 녹화(쇼룸 · 상세 · 3D · 지금) | ✅ 12-08 |
| `preview.gif` | README 맨 위 20초 미리보기(배 돌려 보기 → 내부 구조 → 도면 → 요트). GitHub 는 mp4 를 페이지에서 재생하지 않아 GIF 로 둠 | ✅ 12-08 |
| `screens/` | 화면 사진: 웹 9장(`web-…`, 1600px) · 앱 5장(`app-…`, 에뮬레이터) | ✅ 12-08 |
| `notion.md` | 노션 한 장 정리(왜 → 무엇 → 어떻게 → 결과 → 배운 점 · 링크). 노션에 가져오기(Import → Markdown)로 붙여 넣음 | ✅ 초안 (배운 점은 본인 말로 고침) |
| `presentation-notes.md` | 발표 직전 점검 · 시연 순서 · AI 와 나눈 일 · 예상 질문 6개 | ✅ 초안 |
| `qr_web.png` | 배포 웹 주소 QR 코드 | ✅ 12-04 |
| `jeju_vessel_portfolio.pptx` · `.pdf` | 중간 발표 PPT 14장 | ✅ 12-04 |
| `jeju_vessel_final.pdf` | 최종 발표 자료 14쪽(PDF, 제출용) | ✅ 12-08 |
| `final-deck/` | 같은 발표 자료의 HTML 원본(`index.html` 을 브라우저로 열고 → 키로 넘김, N 키 발표자 노트) | ✅ 12-08 |

- 영상 · 사진을 다시 만들 때: 배포 웹을 Playwright(보이지 않는 크롬)로 열어 녹화하고, 앱은 에뮬레이터에서 `adb shell screenrecord` 로 녹화한 뒤 ffmpeg 로 자막을 넣어 이어 붙였습니다.
- 큰 파일(50MB 넘음)은 GitHub 에 올리지 말고 구글 드라이브 · 유튜브(일부 공개)에 올려 링크만 둡니다.
- QR 코드를 다시 만들 때(주소가 바뀌었을 때): `python -m pip install segno` 후 `python -c "import segno; segno.make('새 주소', error='m').save('portfolio/qr_web.png', scale=12, border=3, dark='#07171D')"`
