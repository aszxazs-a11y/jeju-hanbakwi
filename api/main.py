"""서버의 시작점. 앱을 만들고, 주소 묶음(라우터)을 끼웁니다.

실행:  uvicorn main:app --reload        (api 폴더에서)
확인:  http://localhost:8000/docs       (주소를 직접 눌러 볼 수 있는 화면)

구조 (자세한 설명은 docs/architecture.md)
  routers/   주소 — 요청을 받아 넘기고 결과를 돌려주기만 합니다
  repo.py    DB — 다른 파일은 DB 를 직접 만지지 않고 여기 함수만 부릅니다
  deps.py    주소들이 함께 쓰는 "주입할 것"
"""

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from config import settings
from routers import admin, chat, now, scenes, spots, system
from security import add_security_headers, cors_options, docs_options
from services.errors import ServiceError

# 운영(배포)에서는 /docs · /openapi.json 을 닫습니다(관리자 주소 목록이 그대로 보이므로). 내 컴퓨터에서는 그대로 열립니다.
app = FastAPI(title="트윈쉽스 제주 선박 3D 쇼룸 API", version="1.2.0", **docs_options(settings.production))

# 모든 응답에 보안 머리글(security.py)
app.middleware("http")(add_security_headers)

# 다른 주소의 화면(웹·앱)이 이 서버를 부를 수 있게 허락합니다. 필요한 방식 · 머리글만, localhost 는 개발할 때만.
app.add_middleware(CORSMiddleware, **cors_options(settings.allowed_origins, settings.production))

# 주소 묶음을 끼웁니다. 새 주소 묶음을 만들면 여기에 한 줄 더합니다.
app.include_router(system.router)   # /health
app.include_router(spots.router)    # /meta, /spots
app.include_router(scenes.router)   # /vessels, /scenes  (내 주제: 제주 특수선 장면)
app.include_router(chat.router)     # /chat  (배 설계 상담 챗봇 · Gemini)
app.include_router(now.router)      # /now   (홈 '트윈쉽스는 지금' 소식 카드)
app.include_router(admin.router)    # /admin/... (관리자 모드 · 암호 필요)


@app.exception_handler(ServiceError)
def service_error(_: Request, error: ServiceError):
    """서비스가 '이래서 안 돼요' 라고 하면 그 상태 코드와 까닭을 { detail } 로 돌려줍니다."""
    return JSONResponse(status_code=error.status, content={"detail": error.detail})
