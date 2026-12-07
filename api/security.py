"""서버 보안 설정을 한곳에 모았습니다. (OWASP 점검 12-07, docs/security.md)

  - 운영(배포)에서는 주소 설명 화면(/docs · /openapi.json)을 닫습니다 — 관리자 주소 목록이 그대로 보이기 때문
  - CORS: 필요한 방식 · 머리글만 허락하고, localhost 는 개발할 때만
  - 응답마다 보안 머리글을 붙입니다
"""

from fastapi import Request

# 이 서버가 받는 방식 · 머리글만. ("*" 로 열어 두지 않습니다)
CORS_METHODS = ["GET", "POST", "PATCH", "OPTIONS"]
CORS_HEADERS = ["Content-Type", "X-Admin-Token", "Authorization"]
LOCALHOST_REGEX = r"http://(localhost|127\.0\.0\.1|10\.0\.2\.2)(:\d+)?"

SECURITY_HEADERS = {
    "X-Content-Type-Options": "nosniff",          # 내용 종류를 브라우저가 짐작해 바꾸지 못하게
    "X-Frame-Options": "DENY",                    # 이 서버 응답을 다른 사이트가 틀(iframe)에 넣지 못하게
    "Referrer-Policy": "no-referrer",
    "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",   # JSON 만 주는 서버라 아무것도 불러올 필요가 없음
}


def docs_options(production: bool) -> dict:
    """FastAPI(...) 에 넣을 주소 설명 화면 설정. 운영에서는 모두 끕니다."""
    if production:
        return {"docs_url": None, "redoc_url": None, "openapi_url": None}
    return {}


def cors_options(allowed_origins: list[str], production: bool) -> dict:
    """CORSMiddleware 에 넣을 설정. 개발 중에만 localhost 의 어떤 포트든 허용(Flutter 웹은 실행할 때마다 포트가 바뀜)."""
    return {
        "allow_origins": allowed_origins,
        "allow_origin_regex": None if production else LOCALHOST_REGEX,
        "allow_methods": CORS_METHODS,
        "allow_headers": CORS_HEADERS,
    }


async def add_security_headers(request: Request, call_next):
    """모든 응답에 보안 머리글. 관리자 응답은 브라우저 · 중간 서버가 보관하지 않게 합니다."""
    response = await call_next(request)
    for name, value in SECURITY_HEADERS.items():
        response.headers.setdefault(name, value)
    if request.url.path.startswith("/admin"):
        response.headers["Cache-Control"] = "no-store"
    return response
