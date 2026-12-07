/// 바깥 주소를 열기 전에 확인하는 순수 함수(OWASP 점검 12-07, docs/security.md). 화면 없이 테스트합니다.
///
/// 서버(DB)에서 온 주소를 그대로 열면 `tel:` · `intent:` · `javascript:` 같은 주소가 섞였을 때
/// 전화가 걸리거나 다른 앱이 열릴 수 있어, https 주소만 엽니다.
library;

/// https 주소면 [Uri], 아니면 null(= 열지 않음).
Uri? safeLink(String? url) {
  if (url == null || url.trim().isEmpty) return null;
  final uri = Uri.tryParse(url.trim());
  if (uri == null || uri.scheme != 'https' || uri.host.isEmpty) return null;
  return uri;
}

/// 웹뷰가 처음 띄운 화면([home])과 같은 사이트(스킴 · 호스트 · 포트가 같음)인지.
/// 웹뷰 안에서는 우리 웹 화면만 보여 주고, 다른 사이트 링크는 바깥 브라우저로 넘깁니다.
bool isSameSite(Uri home, Uri target) {
  if (target.scheme == 'about' || target.scheme == 'blob' || target.scheme == 'data') return true; // 웹뷰가 스스로 쓰는 주소
  return target.scheme == home.scheme && target.host == home.host && target.port == home.port;
}
