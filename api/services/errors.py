"""서비스(일)가 "이 요청은 이래서 안 돼요"를 알리는 오류. main.py 가 {detail} JSON 과 상태 코드로 바꿉니다.

주소 파일이 상태 코드를 하나하나 고르지 않아도 되고, 서비스는 HTTP 를 몰라도 됩니다(테스트가 쉬움).
"""


class ServiceError(Exception):
    def __init__(self, status: int, detail: str):
        super().__init__(detail)
        self.status = status
        self.detail = detail
