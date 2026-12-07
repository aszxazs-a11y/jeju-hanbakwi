# 보안 점검 (OWASP 기준)

> 2026-12-07 점검. 기준: 웹 · 서버는 **OWASP Top 10 (2021)**, 앱은 **OWASP Mobile Top 10 (2024)**.
> 코드 읽기 + 자동 검사(npm audit · pip-audit) + 로컬 실행으로 확인했습니다. 외부 모의해킹(침투 시험)은 하지 않았습니다.

✅ 문제없음 · 🔧 이번에 고침 · ⚠️ 남은 위험(알고 두는 것)

## 1. 웹 · 서버 (OWASP Top 10)

| 항목 | 결과 | 무엇을 봤고, 어떻게 했나 |
|---|---|---|
| A01 접근 통제 | ✅ | 관리자 주소(`/admin/*`)는 화면이 아니라 **서버가** 암호를 확인(없거나 틀리면 403). 일반 주소는 숨긴 배 · 카드를 돌려주지 않음(테스트 있음) |
| A02 암호 · 비밀 값 | ✅ | 비밀 키는 `api/.env` 와 Vercel 환경 변수에만. 저장소 전체를 키 모양으로 검색 → 없음. `NEXT_PUBLIC_` 변수는 서버 주소 하나뿐. 통신은 HTTPS(HSTS 켜짐) |
| A03 주입(인젝션 · XSS) | 🔧 | DB 검색어는 필터 문법 글자를 지움(`clean_query`). 화면은 글을 HTML 로 넣지 않음(`dangerouslySetInnerHTML` 0건), 챗봇 답도 글자로만. **고침**: DB 에서 온 링크는 https 일 때만 링크로(웹 `safeHref` · 앱 `safeLink`) — `javascript:` · `tel:` 주소가 섞여도 눌리지 않음 |
| A04 설계 | ⚠️ | AI 는 제안만 하고 사람이 적용(같은 검사). 사용량 제한 · 암호 잠금은 **서버 메모리**에 셈 → Vercel 에서는 서버 조각마다 따로 세어 느슨함. 엄격히 하려면 DB · Redis 에 세야 함 |
| A05 설정 | 🔧 | **고침**: ① 운영 서버에서 `/docs` · `/openapi.json` 닫음(관리자 주소 목록이 보였음) ② CORS 를 `*` 에서 필요한 방식(GET · POST · PATCH) · 머리글만으로, localhost 허용은 개발할 때만 ③ 웹에 보안 머리글(CSP · 틀 금지 · nosniff · Referrer-Policy · Permissions-Policy), `X-Powered-By` 뺌 ④ 서버 응답에도 nosniff · 틀 금지, 관리자 응답은 `no-store` |
| A06 낡은 부품 | 🔧 | `npm audit` 0건, `pip-audit`(설치된 45개) 0건. **고침**: 서버 `requirements.txt` 가 `>=` 라 배포 때마다 다른 버전이 깔릴 수 있었음 → 버전 고정 |
| A07 인증 | ⚠️ | 관리자 암호 12자 이상 강제, 끝까지 비교(`compare_digest`), 10분에 10번 틀리면 잠금. **남은 위험**: 암호 하나를 함께 씀(사람별 계정 · 2단계 인증 없음). 암호는 브라우저 탭(sessionStorage)에만 두지만, 화면에 스크립트가 끼어들면 읽힐 수 있음 → CSP 로 줄임 |
| A08 무결성 | ⚠️ | 글꼴 CSS 를 외부 CDN(jsdelivr)에서 받음. CSP 로 그 주소만 허락했지만 파일 지문(SRI)은 없음. 완전히 막으려면 글꼴을 우리 사이트에 직접 올려야 함 |
| A09 기록 · 감시 | 🔧 | **고침**: 관리자 암호 실패 · 잠금을 서버 로그에 남김(IP · 주소만, 암호 값은 적지 않음 — 테스트 있음). ⚠️ 알림(누가 여러 번 틀리면 알려 주기)은 없음 |
| A10 서버가 대신 요청(SSRF) | ✅ | 서버가 사용자가 준 주소로 요청하지 않음(Gemini 고정 주소만) |

### 웹 CSP 에 남겨 둔 것

- `script-src 'unsafe-inline'`: Next.js 가 화면을 시작할 때 넣는 짧은 코드 때문. 남의 주소의 스크립트는 여전히 막힙니다. 더 조이려면 요청마다 nonce 를 붙여야 합니다(화면이 모두 동적 렌더로 바뀜).
- `/embed/…` 는 `frame-ancestors *`: 앱(Flutter 웹)이 틀로 띄우는 화면이라 열어 둠. 그 밖의 화면(관리자 포함)은 남의 사이트가 틀에 넣을 수 없습니다.
- 운영 서버는 localhost 의 CORS 를 받지 않습니다. 내 컴퓨터의 웹을 **배포 서버**에 붙여 시험하려면 Vercel 의 `ALLOWED_ORIGINS` 에 주소를 넣어야 합니다.

## 2. 앱 (OWASP Mobile Top 10)

| 항목 | 결과 | 무엇을 봤고, 어떻게 했나 |
|---|---|---|
| M1 자격 증명 | ✅ | 앱에 비밀 키 없음(공개 키 · 주소만 `env.json`, git 에 안 올림). 관리자 기능은 앱에 없음 |
| M2 공급망 | ⚠️ | 패키지는 pub.dev 공식 것만. 자동 취약점 검사는 돌리지 않음(`flutter pub outdated` 로 주기적으로 확인 필요) |
| M3 인증 · 권한 | ✅ | 로그인 없이 쓰는 화면만. 서버가 권한을 확인 |
| M4 입력 · 출력 검증 | 🔧 | **고침**: 서버에서 온 주소를 그대로 열던 것 → https 만 엶(`links.dart`). 웹뷰는 **우리 웹 화면만** 보여 주고 다른 사이트 링크는 바깥 브라우저로 넘김(웹뷰에는 주소창이 없어 어디인지 알 수 없으므로) |
| M5 통신 | ✅ | 릴리스 앱은 평문(http) 통신 불가(개발용 debug 빌드만 허용). ⚠️ 인증서 고정(pinning)은 안 함 |
| M6 개인정보 | ✅ | 권한은 인터넷 하나. 챗봇은 동의 뒤에만 질문을 보내고 저장하지 않음([처리방침](privacy.md)) |
| M7 바이너리 보호 | ⚠️ | 릴리스는 코드 줄이기(R8)만. 스토어에 올릴 때 `--obfuscate --split-debug-info` 권장. `key.properties` 가 없으면 **디버그 키로 서명**되므로 그 파일로는 배포하지 말 것 |
| M8 설정 | 🔧 | **고침**: `allowBackup="false"`(앱 자료를 기기 백업으로 빼낼 수 없게). 밖에 열린 화면은 시작 화면 하나. ⚠️ 로그인 돌아오기 주소가 사용자 정의 스킴(`com.goldmagnet…://`)이라 다른 앱이 같은 스킴을 등록할 수 있음(지금 쓰는 화면에는 로그인 없음) |
| M9 저장 | ✅ | 동의 기록은 기기 보안 저장소(Keystore)에. 그 밖의 민감한 자료는 저장하지 않음 |
| M10 암호화 | ✅ | 직접 만든 암호화 없음(플랫폼 · TLS 에 맡김) |

## 3. 다시 점검하는 방법

```powershell
cd web; npm audit --omit=dev
```

```powershell
cd api; python -m pip install pip-audit; python -m pip_audit -r requirements.txt
```

- 배포 뒤 머리글 확인: 브라우저 개발자 도구 > Network > 첫 요청의 Response Headers 에 `Content-Security-Policy` 가 있는지, 콘솔에 CSP 오류가 없는지.
- 배포 서버 `/docs` 가 404 인지, 모르는 출처의 CORS 요청에 `access-control-allow-origin` 이 안 붙는지.
