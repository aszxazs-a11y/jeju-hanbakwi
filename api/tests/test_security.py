"""보안 설정 (OWASP 점검, docs/security.md)."""

from security import CORS_HEADERS, CORS_METHODS, cors_options, docs_options


def test_docs_are_closed_in_production_only():
    assert docs_options(True) == {"docs_url": None, "redoc_url": None, "openapi_url": None}
    assert docs_options(False) == {}   # 내 컴퓨터에서는 /docs 가 그대로 열림


def test_cors_allows_only_needed_methods_and_headers():
    opts = cors_options(["https://example.vercel.app"], True)
    assert opts["allow_origins"] == ["https://example.vercel.app"]
    assert opts["allow_methods"] == CORS_METHODS and "*" not in CORS_METHODS and "DELETE" not in CORS_METHODS
    assert "X-Admin-Token" in CORS_HEADERS and "*" not in CORS_HEADERS


def test_localhost_cors_only_while_developing():
    assert cors_options([], True)["allow_origin_regex"] is None
    assert "localhost" in cors_options([], False)["allow_origin_regex"]


def test_every_response_has_security_headers(client):
    r = client.get("/health")
    assert r.headers["x-content-type-options"] == "nosniff"
    assert r.headers["x-frame-options"] == "DENY"
    assert r.headers["referrer-policy"] == "no-referrer"
    assert "frame-ancestors 'none'" in r.headers["content-security-policy"]


def test_admin_responses_are_not_cached(client):
    assert client.get("/admin/check").headers["cache-control"] == "no-store"
    assert "cache-control" not in client.get("/health").headers


def test_preflight_from_unknown_origin_gets_no_permission(client):
    r = client.options("/vessels", headers={"Origin": "https://evil.example", "Access-Control-Request-Method": "GET"})
    assert "access-control-allow-origin" not in r.headers


def test_client_ip_prefers_the_header_the_platform_sets(client):
    from starlette.requests import Request

    from deps import client_ip

    def req(headers: dict[str, str]):
        return Request({"type": "http", "headers": [(k.encode(), v.encode()) for k, v in headers.items()], "client": ("10.0.0.9", 1)})

    assert client_ip(req({"x-forwarded-for": "1.1.1.1, 2.2.2.2"})) == "1.1.1.1"
    assert client_ip(req({"x-forwarded-for": "9.9.9.9", "x-vercel-forwarded-for": "3.3.3.3"})) == "3.3.3.3"
    assert client_ip(req({})) == "10.0.0.9"


def test_failed_admin_attempt_is_logged_without_the_token(client, monkeypatch, caplog):
    from config import settings
    from deps import admin_guard

    monkeypatch.setattr(settings, "admin_token", "test-admin-token-123")
    admin_guard.reset()
    with caplog.at_level("WARNING", logger="security"):
        client.get("/admin/check", headers={"X-Admin-Token": "wrong-secret-value"})
    assert "관리자 암호 실패" in caplog.text
    assert "wrong-secret-value" not in caplog.text
    admin_guard.reset()
