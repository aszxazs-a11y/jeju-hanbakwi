# 시작하는 방법 — 다음에 다시 열었을 때

이 문서만 따라 하면 **배포된 것 보기 → 내 PC 에서 켜기 → 앱 켜기 → 고쳐서 다시 올리기**까지 할 수 있습니다.
명령은 모두 **PowerShell** 에서, 저장소 폴더(`C:\work\jeju\jeju-hanbakwi`)에서 실행합니다.

## 0. 설치 없이 바로 보기 (배포본)

| 무엇 | 주소 |
|---|---|
| 웹 | <https://jeju-hanbakwi-aszxazs.vercel.app> |
| 서버(API) 응답 예 | <https://jeju-hanbakwi-api-mocha.vercel.app/vessels> (주소 목록 화면 `/docs` 는 운영에서 닫혀 있고, 내 컴퓨터 서버에서 열림) |
| 개인정보 처리방침 | <https://jeju-hanbakwi-aszxazs.vercel.app/privacy> |

폰으로는 [QR 코드](../portfolio/qr_web.png)를 찍으면 됩니다. `my-jeju` 브랜치에 푸시하면 Vercel 이 웹과 서버를 자동으로 다시 배포합니다.

## 1. 준비물 (한 번만)

| 무엇 | 버전 | 확인 명령 | 어디에 쓰나 |
|---|---|---|---|
| Git | 아무거나 | `git --version` | 코드 받기 · 올리기 |
| Node.js | 22 이상 | `node --version` | 웹 |
| Python | 3.12 이상 | `python --version` | 서버 |
| Flutter | 3.50 이상 | `flutter --version` | 앱 (앱을 안 켜면 없어도 됨) |
| Android Studio | 최신 | — | 에뮬레이터 만들기 · Android SDK |
| JDK | 21 | `flutter doctor -v` 의 Java 줄 | 앱 빌드 (Android Studio 의 Java 25 는 안 맞음) |

- 폴더는 **영문 경로**에 둡니다(예: `C:\work\jeju\jeju-hanbakwi`). 한글 경로에서는 Flutter · Gradle 이 실패합니다.
- JDK 21 을 따로 깔았다면 Flutter 에 알려 줍니다: `flutter config --jdk-dir "C:\Program Files\Microsoft\jdk-21.0.13.103-hotspot"`

## 2. 코드 받기

```powershell
git clone https://github.com/aszxazs-a11y/jeju-hanbakwi.git C:\work\jeju\jeju-hanbakwi
cd C:\work\jeju\jeju-hanbakwi
git checkout my-jeju
```

이미 받아 두었으면 `git pull` 만 합니다.

## 3. 비밀 값 넣기

비밀 값은 **git 에 올라가지 않는 파일**에만 둡니다. 채팅 · 캡처 · 문서에 붙여 넣지 않습니다.

| 파일 | 넣을 값 | 어디서 |
|---|---|---|
| `api\.env` | `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`(비밀 키), `GEMINI_API_KEY`, `ADMIN_TOKEN`(관리자 암호, 12자 이상) | Supabase 대시보드 > Project Settings > API Keys · Google AI Studio > Get API key · 암호는 `python -c "import secrets; print(secrets.token_urlsafe(18))"` 로 만듦 |
| `app\env.json` | `API_URL`, `WEB_URL` (비밀 아님) | 아래 6번 |

웹(`web`)은 로컬에서 따로 넣을 값이 없습니다(비워 두면 `http://localhost:8000` 서버를 부름).
`GEMINI_API_KEY` 가 없어도 켜지지만, 챗봇 · 관리자 AI 만 쓸 수 없게 됩니다. `ADMIN_TOKEN` 이 없으면 관리자 화면(`/admin`)만 꺼집니다.

## 4. 설치 (한 번만)

```powershell
.\scripts\setup.cmd
```

서버 가상환경 + 패키지(`api\.venv`), 웹 패키지(`web\node_modules`), 앱 패키지(`flutter pub get`)를 설치하고, 없으면 `api\.env` · `app\env.json` 을 예시 파일에서 만들어 줍니다. 다시 실행해도 괜찮습니다.

## 5. 켜기 · 끄기 (매일)

```powershell
.\scripts\start.cmd
```

서버(8000)와 웹(3000)을 **뒤에서** 켜고, 응답이 올 때까지 기다렸다가 주소를 알려 줍니다. 창을 닫아도 계속 켜져 있습니다.

| 주소 | 무엇 |
|---|---|
| <http://localhost:3000> | 웹 |
| <http://localhost:8000/docs> | 서버 주소 목록(직접 눌러 보기) |
| <http://localhost:3000/admin> | 관리자 화면 — `api\.env` 의 `ADMIN_TOKEN` 으로 들어감 ([관리자 사용법](admin-guide.md)) |

```powershell
.\scripts\stop.cmd
```

8000 · 3000 번을 쓰는 프로그램(과 딸린 node 프로그램)을 모두 끕니다.

- 기록(로그)은 `.run\api.log` · `.run\api.err.log` · `.run\web.log` 에 쌓입니다. 안 켜지면 이 파일 끝을 봅니다.
- `.cmd` 는 PowerShell 실행 정책과 상관없이 `.ps1` 을 돌려 주는 껍데기입니다. 직접 부르려면 `powershell -ExecutionPolicy Bypass -File scripts\start.ps1`.
- VS Code 를 쓰면 `Ctrl+Shift+P` → `Tasks: Run Task` → "서버 + 웹 함께 실행"도 됩니다(터미널 창에 켜짐).

## 6. 앱 켜기 (에뮬레이터)

에뮬레이터는 Android Studio > Device Manager 에서 한 번 만들어 둡니다(예: `Medium_Phone_API_37.0`).

```powershell
.\scripts\app.cmd
```

켜진 에뮬레이터가 없으면 첫 번째 에뮬레이터를 켠 뒤 `flutter run` 합니다. 앱이 뜬 터미널에서 `r` = 다시 그리기, `R` = 처음부터, `q` = 끄기.

`app\env.json` 으로 **어느 서버를 쓸지** 고릅니다.

| 쓰고 싶은 서버 | `API_URL` | `WEB_URL` |
|---|---|---|
| 배포 서버 (PC 서버 없이 됨) | `https://jeju-hanbakwi-api-mocha.vercel.app` | `https://jeju-hanbakwi-aszxazs.vercel.app` |
| 내 PC 서버 (5번으로 켜 둔 것) | `http://10.0.2.2:8000` | `http://10.0.2.2:3000` |

`10.0.2.2` 는 에뮬레이터 안에서 본 "내 PC" 주소입니다. 배 상세의 '3D · 도면 보기'는 `WEB_URL` 의 웹 화면을 앱 안에 띄웁니다.

설치 파일(APK)로 깔아 두려면(디버그보다 가볍고 빠름):

```powershell
cd app
flutter build apk --release --dart-define-from-file=env.json
adb install -r build\app\outputs\flutter-apk\app-release.apk
```

`adb` 는 `C:\Android\Sdk\platform-tools\adb.exe` 에 있습니다.

## 7. 고친 뒤 검사

| 어디 | 명령 (그 폴더에서) |
|---|---|
| 서버 | `.venv\Scripts\python.exe -m pytest -q` |
| 웹 | `npm run lint` · `npx tsc --noEmit` · `npm test` · `npm run build` |
| 앱 | `flutter analyze` · `flutter test` |

모두 통과하고 화면까지 확인한 뒤 커밋합니다. 무엇을 확인했는지는 [체크리스트](CHECKLIST.md)에 적습니다.

## 8. 다시 올리기 (배포)

```powershell
git add <고친 파일>
git commit -m "무엇을 왜 고쳤는지"
git push origin my-jeju
```

- 웹(Root Directory `web`)과 서버(Root Directory `api`)는 Vercel 이 **자동으로** 다시 배포합니다(1분 안팎).
- DB(Supabase) 표를 바꿨다면 **푸시하기 전에** Supabase > SQL Editor 에서 `supabase/migrations/` 의 새 파일(예: `004_admin.sql` · `005_admin_log.sql` · `006_rate_counts.sql`)을 실행합니다. 서버 코드가 새 칸을 먼저 찾으면 배 목록 · 소식 카드가 오류가 납니다.
- 로컬 도커 DB 에 새 마이그레이션을 넣을 때: `Get-Content supabase\migrations_admin.sql -Raw | docker compose -f dev/docker-compose.yml exec -T db psql -U postgres` (여러 번 실행해도 안전)
- 앱은 자동 배포가 없습니다. 웹 화면(3D · 도면)만 바꿨으면 앱을 다시 깔 필요가 없고, Flutter 화면을 바꿨으면 6번처럼 다시 빌드해 설치합니다. 스토어에 올리는 방법은 [스토어 배포](store-release.md).

## 9. 막힐 때

| 증상 | 까닭 | 할 일 |
|---|---|---|
| `start` 가 "이미 켜져 있어요" | 8000 · 3000 번을 다른 프로그램이 씀 | `.\scripts\stop.cmd` 후 다시 |
| 서버가 응답하지 않음 | `api\.env` 값이 비었거나 틀림 | `.run\api.err.log` 끝 보기 |
| 웹이 "임시 데이터로 보여 주는 중" | 서버가 꺼져 있음 | 서버를 켜거나 배포 서버 주소 사용 |
| 앱 빌드가 Java · Gradle 오류 | JDK 25 로 빌드됨 | 1번의 `flutter config --jdk-dir` |
| 에뮬레이터가 "응답 없음(ANR)" · 느림 | PC 메모리 부족 | 다른 프로그램을 끄고, 디버그 대신 릴리스 APK 로 |
| `.ps1` 을 실행할 수 없다고 함 | PowerShell 실행 정책 | `.cmd` 로 실행 |
