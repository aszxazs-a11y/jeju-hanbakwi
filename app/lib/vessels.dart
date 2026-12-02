// 특수선 · 장면을 다루는 순수 함수들. 화면 없이 테스트합니다. (웹 web/src/lib/scenes.ts 와 같은 규칙)
import 'models/vessel.dart';

/// 장면 거르기. [vessel](배 이름표)이 있으면 그 배의 장면만, [q](검색어)가 있으면
/// 제목 · 포구 · 주소 · 한 줄에서 찾습니다. 비어 있는 조건은 무시하고, 없는 배 이름표면 빈 목록입니다.
List<Scene> filterScenes(List<Scene> scenes, List<Vessel> vessels, {String q = '', String vessel = ''}) {
  final word = q.trim().toLowerCase();
  Vessel? target;
  if (vessel.isNotEmpty) {
    target = findVesselBySlug(vessels, vessel);
    if (target == null) return [];
  }
  return [
    for (final s in scenes)
      if ((target == null || s.vesselId == target.id) &&
          (word.isEmpty || '${s.title} ${s.portName} ${s.address} ${s.oneLiner}'.toLowerCase().contains(word)))
        s,
  ];
}

Vessel? findVessel(List<Vessel> vessels, int id) {
  for (final v in vessels) {
    if (v.id == id) return v;
  }
  return null;
}

Vessel? findVesselBySlug(List<Vessel> vessels, String slug) {
  for (final v in vessels) {
    if (v.slug == slug) return v;
  }
  return null;
}

/// 배마다 장면이 몇 곳인지. (홈 카드의 "장면 n곳")
Map<int, int> countScenesByVessel(List<Scene> scenes) {
  final counts = <int, int>{};
  for (final s in scenes) {
    counts[s.vesselId] = (counts[s.vesselId] ?? 0) + 1;
  }
  return counts;
}

/// 홈 미리보기: 배마다 첫 장면 하나씩 → 모든 배가 고루 보이게. 장면이 없는 배는 건너뜁니다.
List<Scene> previewScenes(List<Scene> scenes, List<Vessel> vessels) => [
  for (final v in vessels)
    for (final s in scenes.where((s) => s.vesselId == v.id).take(1)) s,
];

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

/// 위도 · 경도를 소수 4자리 글자로. 예: "33.5325, 126.8850"
String formatLatLng(double lat, double lng) => '${lat.toStringAsFixed(4)}, ${lng.toStringAsFixed(4)}';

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
