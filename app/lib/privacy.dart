import 'dart:convert';

/// 챗봇 개인정보 수집 · 이용 동의서의 글과 동의 기록을 다루는 순수 함수.
/// 웹 web/src/lib/privacy.ts · 문서 docs/privacy.md 와 같은 내용이니, 고칠 때 함께 고칩니다.
/// 처리방침 전문은 웹의 /privacy 페이지를 엽니다(글을 한 곳에만 두려고).

/// 글을 고치면 날짜를 바꿉니다. 날짜가 바뀌면 예전 동의는 무효 → 다시 동의를 받습니다.
const String consentVersion = '2026-12-07';

class ConsentItem {
  const ConsentItem(this.label, this.value);
  final String label;
  final String value;
}

const List<ConsentItem> consentItems = [
  ConsentItem('수집 항목', '챗봇에 적은 질문 내용, 접속 IP 주소'),
  ConsentItem('이용 목적', '질문에 답하기(배 자료 · 도면 용어 찾기), 지나친 사용 막기(사용량 제한)'),
  ConsentItem('보관 기간', '질문은 저장하지 않고 답을 만들면 끝. IP 주소는 되돌릴 수 없는 지문(해시)으로 바꿔 사용량을 세는 데만 쓰고 이틀 안에 지움'),
  ConsentItem('국외 이전', '질문 내용 → Google LLC(미국, Gemini API)로 보내 답을 만듦. 무료 등급이라 Google 이 서비스 개선에 쓰거나 사람이 검토할 수 있음'),
  ConsentItem('거부할 권리', '동의하지 않아도 쇼룸 · 3D · 도면은 모두 쓸 수 있어요. 챗봇만 쓸 수 없어요.'),
];

const String consentWarning = '질문에 이름 · 전화번호 · 주소 같은 개인정보를 적지 마세요.';

/// 동의한 기록(이 기기에만 남김)
String makeConsent(DateTime now) => jsonEncode({'version': consentVersion, 'agreedAt': now.toUtc().toIso8601String()});

/// 저장된 글이 지금 버전에 동의한 기록이면 동의한 때, 아니면(없음 · 깨짐 · 옛 버전) null
DateTime? parseConsent(String? raw) {
  if (raw == null || raw.isEmpty) return null;
  try {
    final v = jsonDecode(raw);
    if (v is! Map || v['version'] != consentVersion || v['agreedAt'] is! String) return null;
    return DateTime.tryParse(v['agreedAt'] as String);
  } on FormatException {
    return null;
  }
}

/// 처리방침 전문(웹 페이지) 주소
String privacyUrl(String webUrl) => '$webUrl/privacy';
