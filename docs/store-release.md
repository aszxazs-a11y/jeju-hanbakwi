# 스토어 배포 — 구글 플레이 · 앱 스토어

Flutter 앱은 같은 코드로 안드로이드(구글 플레이)와 iOS(앱 스토어)에 올릴 수 있습니다. 다만 두 스토어 모두 **개발자 등록(돈) · 본인 확인 · 심사**를 거쳐야 하고, 조건이 자주 바뀝니다.
이 문서는 **2026-12-04 에 확인한 조건**과 우리 앱에서 **이미 해 둔 것 / 남은 것**, 그리고 순서를 적습니다. 올리기 직전에 각 스토어의 공식 도움말을 다시 확인하세요.

## 한눈에 비교

| | 구글 플레이 (안드로이드) | 앱 스토어 (iOS) |
|---|---|---|
| 개발자 등록비 | **US$25, 한 번만** | **US$99, 해마다** (한국 원화 가격은 Apple Developer 앱에서 확인 · 약 12~13만 원) |
| 필요한 컴퓨터 | Windows 로 됨 (지금 PC) | **Mac + Xcode 필수** (Windows 로는 빌드 · 업로드 불가) |
| 올리는 파일 | AAB(`.aab`) | Xcode 로 만든 아카이브(`.ipa`) |
| 처음 올리기 전 조건 | 2023-11-13 이후 만든 **개인 계정은 비공개 테스트: 테스터 12명 이상이 14일 연속** 참여해야 정식 출시 신청 가능 | TestFlight 베타는 선택 |
| 심사 | 정식 출시 신청 후 보통 7일 안팎 | 보통 며칠 안 |
| 꼭 내는 것 | 개인정보처리방침 URL, 데이터 보안 양식, 콘텐츠 등급, 타깃 연령, 스크린샷 · 아이콘 | 개인정보처리방침 URL, 앱 개인정보 라벨, 스크린샷 · 아이콘, 심사용 메모 |
| 대상 SDK | 새 앱 · 업데이트는 **Android 16(API 36) 이상** 대상(2026-08-31 부터) | 최신 Xcode · iOS SDK 로 빌드 |

## 우리 앱에서 해 둔 것 / 남은 것

| 항목 | 상태 |
|---|---|
| 릴리스 서명 설정 (`app/android/app/build.gradle.kts` — `key.properties` 가 있으면 내 키로, 없으면 디버그 키로) | ✅ 12-04 |
| 키 설정 예시 파일 [`app/android/key.properties.example`](../app/android/key.properties.example) · 키 파일은 git 제외 | ✅ 12-04 |
| AAB 빌드 (`flutter build appbundle`) 성공 · 대상 SDK 36 · 앱 이름 '제주의 배' | ✅ 12-04 (디버그 키 서명이라 업로드는 아직 불가) |
| 개인정보처리방침 URL: <https://jeju-hanbakwi-aszxazs.vercel.app/privacy> · 챗봇 동의 절차 | ✅ 12-04 ([개인정보](privacy.md)) |
| 앱 ID(`applicationId`)를 내 것으로 바꾸기 — 지금 `com.goldmagnet.jeju_hanbakwi`(수업 샘플 이름) | ⏳ 올리기 직전에 (한 번 올리면 못 바꿈) |
| 업로드 키 만들기 · `key.properties` 채우기 | ⏳ 본인이 직접 (비밀번호는 본인만 알아야 함) |
| 앱 아이콘 (지금은 Flutter 기본 아이콘) | ⏳ |
| 스토어 그림: 아이콘 512×512, 그래픽 1024×500, 폰 스크린샷 2장 이상 | ⏳ |
| 테스터 12명 모집 (14일) | ⏳ |
| iOS 폴더 (`app/ios`) | ⏳ 없음 — Mac 에서 만들어야 함 |

## 구글 플레이에 올리는 순서

### 1. 개발자 계정 만들기 (본인)

1. <https://play.google.com/console> 에서 구글 계정으로 가입, **개인(Personal)** 계정을 고릅니다.
2. 등록비 US$25 를 냅니다(한 번만).
3. 본인 확인(신분증) · 연락처(전화 · 이메일) 확인을 합니다. 실제 안드로이드 폰으로 확인을 요구하기도 합니다.

### 2. 업로드 키 만들기 (본인, 한 번만)

스토어에 올리는 파일은 **내 키로 서명**해야 합니다. 키를 잃어버리면 업데이트가 어려우니 **저장소 밖에 두고 따로 백업**합니다.

```powershell
New-Item -ItemType Directory -Force $env:USERPROFILE\keys
```

```powershell
& "C:\Program Files\Microsoft\jdk-21.0.13.103-hotspot\bin\keytool.exe" -genkey -v -keystore $env:USERPROFILE\keys\jeju-vessel-upload.jks -keyalg RSA -keysize 2048 -validity 10000 -alias upload
```

비밀번호와 이름 등을 물어봅니다. 그다음 `app\android\key.properties.example` 을 `app\android\key.properties` 로 복사해 비밀번호와 키 경로를 채웁니다. (`key.properties` · `.jks` 는 git 에 올라가지 않습니다. 비밀번호를 채팅 · 캡처에 붙여 넣지 마세요.)

구글 플레이는 처음 올릴 때 **Play 앱 서명**을 켜 줍니다. 구글이 진짜 배포 키를 보관하고, 우리 키는 "업로드용"이 됩니다. 업로드 키를 잃어버려도 Play Console 에서 바꿀 수 있습니다.

### 3. 앱 ID · 이름 · 버전 정하기

- `app/android/app/build.gradle.kts` 의 `applicationId` 를 내 것으로 바꿉니다. 예: `io.github.aszxazs.jejuvessel` (영문 소문자 · 숫자 · 밑줄, 점으로 나눔). **한 번 올리면 바꿀 수 없습니다.**
- 폰에 보이는 이름은 `app/android/app/src/main/AndroidManifest.xml` 의 `android:label`(지금 '제주의 배').
- 버전은 `app/pubspec.yaml` 의 `version: 1.0.0+1` — `+` 뒤 숫자(versionCode)는 **올릴 때마다 1씩** 올립니다.

### 4. AAB 만들기

`app\env.json` 이 **배포 서버 주소**인지 확인한 뒤([시작하는 방법](start.md) 6번):

```powershell
cd app
flutter build appbundle --release --dart-define-from-file=env.json
```

결과: `app\build\app\outputs\bundle\release\app-release.aab`. `key.properties` 가 없으면 디버그 키로 서명되어 Play Console 이 받지 않습니다.

### 5. Play Console 에 앱 만들고 정보 채우기

1. **앱 만들기**: 앱 이름 '트윈쉽스 제주 선박 3D 쇼룸', 기본 언어 한국어, 앱(게임 아님), 무료.
2. **앱 콘텐츠**(대시보드의 "앱 설정")
   - 개인정보처리방침: `https://jeju-hanbakwi-aszxazs.vercel.app/privacy`
   - 광고: 없음 · 앱 접근 권한: 로그인 없이 모든 기능 사용 가능
   - 콘텐츠 등급: 설문에 답하면 등급이 나옵니다(폭력 · 도박 등 없음)
   - 타깃 연령: 13세 이상 권장(챗봇이 외부 AI 를 씀)
   - **데이터 보안**: 아래 표처럼 적습니다.
3. **스토어 등록정보**: 짧은 설명(80자), 자세한 설명(4,000자), 아이콘 512×512, 그래픽 이미지 1024×500, 폰 스크린샷 2장 이상. 설명에 **"학습용 개념 모형, 트윈쉽스 공식 앱 아님"** 을 꼭 적습니다(다른 회사 이름을 쓰므로 공식 앱으로 오해하면 거절될 수 있음).

데이터 보안 양식에 적을 내용(우리 앱 기준):

| 질문 | 답 |
|---|---|
| 사용자 데이터를 수집하거나 공유하나요? | 예 — 챗봇 질문 |
| 어떤 데이터 | 앱 활동 > 기타 사용자 제작 콘텐츠(챗봇에 적은 질문) |
| 수집 · 공유 | 수집(서버를 거침), 공유(Google Gemini 로 보내 답을 만듦) |
| 임시 처리인가요? | 예 — 저장하지 않고 답을 만들면 끝 |
| 필수인가요? | 선택 — 챗봇을 쓸 때만, 동의 후 |
| 목적 | 앱 기능 |
| 전송 중 암호화 | 예 (HTTPS) |
| 삭제 요청 | 저장하지 않으므로 해당 없음 |

### 6. 비공개 테스트 (개인 계정 필수)

1. **테스트 > 비공개 테스트**에 트랙을 만들고 AAB 를 올립니다.
2. 테스터 이메일(구글 계정)을 **12명 이상** 넣고, 참여 링크를 보내 **테스터로 참여(opt-in)** 하게 합니다. 수업 동기들에게 부탁하면 됩니다.
3. **14일 연속** 12명 이상이 참여 상태여야 합니다. 중간에 나간 사람은 세지 않으니 15명쯤 넉넉히 모읍니다.
4. 14일이 지나면 대시보드에서 **프로덕션 액세스 신청** → 테스트 내용 설문 → 심사.

### 7. 정식 출시

프로덕션 트랙에 같은 AAB(또는 versionCode 를 올린 새 AAB)를 올리고 출시합니다. 업데이트할 때마다 versionCode 를 올리고 4번부터 반복합니다.

## 앱 스토어(iOS)에 올리는 순서 (Mac 이 생기면)

1. **Apple Developer Program** 가입(연 US$99). 개인은 Apple 계정 + 본인 확인.
2. Mac 에 Xcode · Flutter 설치 후, 저장소 `app` 폴더에서 iOS 폴더를 만듭니다: `flutter create --platforms=ios .`
3. Xcode 로 `app/ios/Runner.xcworkspace` 를 열고 **Bundle Identifier**(예: `io.github.aszxazs.jejuvessel`) · 팀(서명)을 정합니다.
4. `flutter build ipa --release --dart-define-from-file=env.json` → Xcode 의 Organizer(또는 Transporter)로 App Store Connect 에 업로드.
5. App Store Connect 에서 앱 정보 · 스크린샷 · **개인정보처리방침 URL** · **앱 개인정보 라벨**(데이터 보안과 같은 내용) 입력 → TestFlight 로 먼저 시험 → 심사 제출.

iOS 심사에서 주의할 것:
- **외부 AI 로 개인정보를 보내면 먼저 알리고 동의를 받아야** 합니다. 우리 챗봇의 동의 창이 이 역할을 합니다.
- **웹사이트를 감싸기만 한 앱은 거절**될 수 있습니다(최소 기능). 우리 앱은 쇼룸 · 배 상세 · 챗봇이 Flutter 화면이고 3D · 도면만 웹 화면이라 괜찮을 가능성이 크지만, 심사 메모에 "3D · 도면은 웹 기술로 그린 화면"이라고 적어 둡니다.
- 다른 회사(트윈쉽스) 이름 · 상표: "학습용 · 공식 앱 아님"을 설명과 앱 안에 적습니다.

Windows 만 있다면: 클라우드 Mac 빌드 서비스(예: Codemagic)로 빌드 · 업로드할 수도 있지만, Apple Developer Program 가입(연회비)은 똑같이 필요합니다.

## 참고한 곳 (2026-12-04 확인)

- 구글: [새 개인 개발자 계정의 앱 테스트 요건](https://support.google.com/googleplay/android-developer/answer/14151465) — 테스터 12명 · 14일 연속, 2023-11-13 이후 만든 개인 계정
- 대상 API 36(2026-08-31부터): 구글 공식 "대상 API 수준 요건" 페이지 기준으로 여러 정리 글이 같은 내용([예](https://median.co/blog/google-plays-target-api-level-requirement-for-android-apps)) — 올리기 전에 Play Console 경고로 다시 확인
- Apple: 연 US$99 "현지 통화로" — 한국 원화 가격은 Apple Developer 앱에서 확인
- Gemini 무료 등급 약관(입력 · 출력을 제품 개선에 쓰고 사람이 검토할 수 있음): [Gemini API 추가 약관](https://ai.google.dev/gemini-api/terms)
