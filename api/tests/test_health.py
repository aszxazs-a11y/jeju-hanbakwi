from fastapi.testclient import TestClient

from main import app

client = TestClient(app)


def test_health_서버가_켜져_있으면_ok():
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json() == {"status": "ok"}


def test_웹_주소에서_불러도_허락된다():
    # 웹(3000)이 이 서버를 부를 수 있어야 D3 에 화면을 연결할 수 있습니다.
    res = client.get("/health", headers={"Origin": "http://localhost:3000"})
    assert res.headers.get("access-control-allow-origin") == "http://localhost:3000"
