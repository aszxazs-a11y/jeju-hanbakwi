// 내 주제(제주 특수선)의 자료 모양. docs/api.md 의 Vessel 을 그대로 옮겼습니다.
// 웹의 web/src/lib/types.ts 와 같은 모양입니다.
// (12-02: 웹에서 '바다 장면' 화면을 빼면서 앱도 장면(Scene)을 쓰지 않습니다)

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

/// 배 목록 한 묶음. 서버에서 왔는지(임시 데이터인지)도 함께 담습니다.
class VesselData {
  final List<Vessel> vessels;
  final bool fromServer;

  const VesselData({required this.vessels, required this.fromServer});
}
