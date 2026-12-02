// 내 주제(제주 특수선)의 자료 모양. docs/api.md 의 Vessel · Scene 을 그대로 옮겼습니다.
// 웹의 web/src/lib/types.ts 와 같은 모양입니다.

double? _toDouble(Object? v) => v == null ? null : (v as num).toDouble();

/// 특수선 한 척. (배 그림 · 치수는 학습용 개념, 실제 설계 아님)
class Vessel {
  final int id;
  final String slug; // haenyeo_support · floating_shelter · debris_drone · wind_ctv · electric_yacht
  final String name;
  final String role; // 하는 일
  final String why; // 왜 필요한가
  final double? assumedLengthM;
  final double? assumedBeamM;
  final String? imageUrl;
  final String? imageCredit;
  final String? sourceUrl;

  const Vessel({
    required this.id,
    required this.slug,
    required this.name,
    required this.role,
    required this.why,
    this.assumedLengthM,
    this.assumedBeamM,
    this.imageUrl,
    this.imageCredit,
    this.sourceUrl,
  });

  factory Vessel.fromJson(Map<String, dynamic> j) => Vessel(
    id: j['id'] as int,
    slug: j['slug'] as String,
    name: j['name'] as String,
    role: (j['role'] ?? '') as String,
    why: (j['why'] ?? '') as String,
    assumedLengthM: _toDouble(j['assumed_length_m']),
    assumedBeamM: _toDouble(j['assumed_beam_m']),
    imageUrl: j['image_url'] as String?,
    imageCredit: j['image_credit'] as String?,
    sourceUrl: j['source_url'] as String?,
  );
}

/// 마을 앞바다 장면 하나. 배 위치(lat, lng)는 포구에서 바다 쪽으로 띄운 가상 위치입니다.
class Scene {
  final int id;
  final int vesselId;
  final String title;
  final String portName;
  final String address;
  final String area;
  final double lat;
  final double lng;
  final String oneLiner;
  final String? imageUrl;
  final String? imageCredit;
  final String dataSource;

  const Scene({
    required this.id,
    required this.vesselId,
    required this.title,
    required this.portName,
    required this.address,
    required this.area,
    required this.lat,
    required this.lng,
    required this.oneLiner,
    this.imageUrl,
    this.imageCredit,
    this.dataSource = '',
  });

  factory Scene.fromJson(Map<String, dynamic> j) => Scene(
    id: j['id'] as int,
    vesselId: j['vessel_id'] as int,
    title: j['title'] as String,
    portName: (j['port_name'] ?? '') as String,
    address: (j['address'] ?? '') as String,
    area: (j['area'] ?? '') as String,
    lat: (j['lat'] as num).toDouble(),
    lng: (j['lng'] as num).toDouble(),
    oneLiner: (j['one_liner'] ?? '') as String,
    imageUrl: j['image_url'] as String?,
    imageCredit: j['image_credit'] as String?,
    dataSource: (j['data_source'] ?? '') as String,
  );
}

/// 배 목록 + 장면 목록 한 묶음. 서버에서 왔는지(임시 데이터인지)도 함께 담습니다.
class SceneData {
  final List<Vessel> vessels;
  final List<Scene> scenes;
  final bool fromServer;

  const SceneData({required this.vessels, required this.scenes, required this.fromServer});
}
