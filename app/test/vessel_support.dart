import 'package:jeju_hanbakwi/api/api_client.dart';
import 'package:jeju_hanbakwi/models/vessel.dart';

/// 테스트용 배 JSON (docs/api.md 의 Vessel 모양).
Map<String, dynamic> vesselJson({
  required int id,
  required String slug,
  required String name,
  num? length = 12,
  num? beam = 4.5,
}) => {
  'id': id,
  'slug': slug,
  'name': name,
  'role': '$name 이 하는 일',
  'why': '$name 이 필요한 까닭',
  'assumed_length_m': length,
  'assumed_beam_m': beam,
  'image_url': '/images/vessels/haenyeo-support.svg',
  'image_credit': '직접 그림',
  'source_url': 'https://example.com',
  'model_url': null,
};

/// 테스트용 장면 JSON (docs/api.md 의 Scene 모양).
Map<String, dynamic> sceneJson({
  required int id,
  required int vesselId,
  required String title,
  String port = '하도포구',
  String address = '제주시 구좌읍 하도리',
  String oneLiner = '한 줄 소개',
}) => {
  'id': id,
  'vessel_id': vesselId,
  'title': title,
  'port_name': port,
  'address': address,
  'area': '동부',
  'lat': 33.51,
  'lng': 126.9,
  'port_lat': 33.5,
  'port_lng': 126.89,
  'one_liner': oneLiner,
  'image_url': '/images/vessels/haenyeo-support.svg',
  'image_credit': '직접 그림',
  'image_source_url': null,
  'data_source': '공공데이터 예시',
};

List<Vessel> sampleVessels() => [
  Vessel.fromJson(vesselJson(id: 1, slug: 'haenyeo_support', name: '해녀작업지원선')),
  Vessel.fromJson(vesselJson(id: 2, slug: 'wind_ctv', name: '해상풍력 인력이송선 CTV')),
];

List<Scene> sampleScenes() => [
  Scene.fromJson(sceneJson(id: 1, vesselId: 1, title: '하도 앞바다 · 해녀작업지원선')),
  Scene.fromJson(
    sceneJson(id: 2, vesselId: 1, title: '김녕 앞바다 · 해녀작업지원선', port: '김녕항', address: '제주시 구좌읍 김녕리'),
  ),
  Scene.fromJson(
    sceneJson(id: 3, vesselId: 2, title: '한림 앞바다 · CTV', port: '한림항', address: '제주시 한림읍', oneLiner: '풍력 단지로'),
  ),
];

/// 서버 없이 특수선 화면을 시험하는 가짜 ApiClient.
class VesselFakeApi extends ApiClient {
  VesselFakeApi({this.fail = false}) : super(baseUrl: 'http://fake');
  bool fail;

  @override
  Future<List<Vessel>> getVessels() async {
    if (fail) throw const ApiException('서버에 연결할 수 없어요. 잠시 후 다시 시도해 주세요.');
    return sampleVessels();
  }

  @override
  Future<List<Scene>> getAllScenes() async {
    if (fail) throw const ApiException('서버에 연결할 수 없어요. 잠시 후 다시 시도해 주세요.');
    return sampleScenes();
  }
}

/// 임시 데이터 대신 쓰는 가짜 (배 1척 · 장면 1곳).
Future<SceneData> fakeSample() async => SceneData(
  vessels: [sampleVessels().first],
  scenes: [sampleScenes().first],
  fromServer: false,
);
