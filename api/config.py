"""환경변수(.env)를 한 곳에서 읽습니다.

비밀 값은 코드에 적지 않고 api/.env 파일에 둡니다. (.env 는 git 에 올라가지 않습니다)
처음에는 .env.example 을 .env 로 복사해서 값을 채우세요.
"""

import os
from pathlib import Path

from dotenv import load_dotenv

# 어디서 실행하든 api/.env 를 읽도록 이 파일 위치를 기준으로 찾습니다.
load_dotenv(Path(__file__).parent / ".env")


def _env(name: str, default: str = "") -> str:
    return os.getenv(name, default).strip()


class Settings:
    # Supabase (DB)
    supabase_url = _env("SUPABASE_URL").rstrip("/")
    supabase_service_role_key = _env("SUPABASE_SERVICE_ROLE_KEY")

    # 이 서버를 불러도 되는 화면 주소들(쉼표로 구분). 배포한 웹·앱 주소를 여기에 추가합니다.
    allowed_origins = [o.strip() for o in _env("ALLOWED_ORIGINS", "http://localhost:3000").split(",") if o.strip()]

    # Gemini (챗봇). 키는 Google AI Studio 에서 발급. 모델은 바꾸고 싶을 때만 적습니다.
    # (12-03: gemini-2.5-flash 는 새 키에서 404 "더는 열리지 않음" → Gemini 가 권한 3.5 flash-lite 로)
    gemini_api_key = _env("GEMINI_API_KEY")
    gemini_model = _env("GEMINI_MODEL", "gemini-3.5-flash-lite")

    # 운영(배포) 서버인지. Vercel 은 VERCEL=1 을 스스로 넣어 줍니다. 다른 곳에 올릴 때는 APP_ENV=production.
    # 운영에서는 /docs 를 닫고 localhost 의 CORS 를 막습니다(security.py).
    production = bool(_env("VERCEL")) or _env("APP_ENV").lower() == "production"

    # 관리자 암호 (웹 /admin). 12자 이상이어야 관리자 모드가 켜집니다. 비우면 관리자 주소는 모두 503.
    # 넘겨받은 사람에게 따로 전하고, 코드 · 문서 · 채팅에 적지 않습니다. 바꾸려면 이 값만 바꾸고 서버를 다시 켭니다.
    admin_token = _env("ADMIN_TOKEN")


settings = Settings()
