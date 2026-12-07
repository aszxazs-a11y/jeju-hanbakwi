// 특수선을 다루는 순수 함수들. 화면 없이 테스트합니다. (웹 web/src/lib/scenes.ts 의 배 부분과 같은 규칙)
import 'models/vessel.dart';

Vessel? findVesselBySlug(List<Vessel> vessels, String slug) {
  for (final v in vessels) {
    if (v.slug == slug) return v;
  }
  return null;
}

/// 가정 치수 글자. 둘 다 없으면 빈 글자. 예: "길이 12m · 폭 4m (가정)"
String formatAssumedSize(Vessel v) {
  final parts = [
    if (v.assumedLengthM != null) '길이 ${_trim(v.assumedLengthM!)}m',
    if (v.assumedBeamM != null) '폭 ${_trim(v.assumedBeamM!)}m',
  ];
  return parts.isEmpty ? '' : '${parts.join(' · ')} (가정)';
}

/// 12.0 → "12", 4.5 → "4.5" (웹의 숫자 표시와 맞춥니다)
String _trim(double n) => n == n.roundToDouble() ? n.toInt().toString() : n.toString();

/// 앱이 웹뷰로 띄울 배 한 척 쇼룸 주소(웹 `web/src/app/embed/ship`). 3D · 내부 구조 · 도면 7장은 웹에서 한 번만 만들고 앱은 그대로 띄웁니다.
/// [webUrl] 은 `Config.webUrl`(끝의 / 는 이미 떼어 둔 값). 이름표는 주소에 안전하게 넣습니다.
String vesselShowroomUrl(String webUrl, String slug) =>
    Uri.parse('$webUrl/embed/ship').replace(queryParameters: {'slug': slug}).toString();

/// 앱이 웹뷰로 띄울 요트 주문제작 주소(웹 `web/src/app/embed/yacht`). 3D 꾸미기 · 배치도 · 고른 사양은 웹에서 한 번만 만듭니다.
String yachtStudioUrl(String webUrl) => '$webUrl/embed/yacht';

/// 01, 02 … 두 자리 번호 (웹 쇼룸의 배 번호 탭과 같은 표기)
String twoDigit(int index) => (index + 1).toString().padLeft(2, '0');

/// 서버가 주는 배 그림 주소(웹 기준 "/images/vessels/이름.svg")를 앱에 넣어 둔 그림 경로로 바꿉니다.
/// 웹 서버에 묻지 않아도 그림이 나오게 하려는 것. 앱에 없는 그림이면 null → 대체 그림.
String? vesselAssetPath(String? imageUrl) {
  if (imageUrl == null) return null;
  final match = RegExp(r'^/images/vessels/([a-z0-9-]+)\.svg$').firstMatch(imageUrl);
  final name = match?.group(1);
  return (name != null && bundledVesselImages.contains(name)) ? 'assets/vessels/$name.svg' : null;
}

/// app/assets/vessels/ 에 넣어 둔 그림 이름. 배를 더하면 그림을 복사하고 여기에도 적습니다.
const bundledVesselImages = {'haenyeo-support', 'floating-shelter', 'debris-drone', 'wind-ctv', 'electric-yacht'};
