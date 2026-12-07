import 'package:jeju_hanbakwi/api/api_client.dart';
import 'package:jeju_hanbakwi/chat.dart';
import 'package:jeju_hanbakwi/models/cursor_page.dart';
import 'package:jeju_hanbakwi/models/vessel.dart';
import 'package:jeju_hanbakwi/twinships.dart';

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

List<Vessel> sampleVessels() => [
  Vessel.fromJson(vesselJson(id: 1, slug: 'haenyeo_support', name: '해녀작업지원선')),
  Vessel.fromJson(vesselJson(id: 2, slug: 'wind_ctv', name: '해상풍력 인력이송선 CTV', length: 20, beam: 7)),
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

  /// 트윈쉽스 지금 카드: 처음 카드 6장을 서버가 준 것처럼 (fail 이면 서버에 닿지 못함)
  @override
  Future<CursorPage<NowItem>> getNow({int? cursor, int size = 20}) async {
    if (fail) throw const ApiException('서버에 연결할 수 없어요. 잠시 후 다시 시도해 주세요.');
    return CursorPage(items: TwinshipsNow.fallbackItems, nextCursor: null);
  }

  /// 점검 LAB: 받은 질문을 기록하고, 도구 하나를 부른 것처럼 답합니다.
  final chatSent = <List<Map<String, String>>>[];

  @override
  Future<ChatReply> postChat(List<Map<String, String>> messages, {String? vesselSlug}) async {
    chatSent.add(messages);
    if (fail) throw const ApiException('서버에 연결할 수 없어요. 잠시 후 다시 시도해 주세요.');
    return const ChatReply(
      reply: '**가정** 폭은 7m 예요.',
      tools: [ToolUse('get_vessel', {'slug': 'wind_ctv'})],
      model: 'fake',
      elapsedMs: 5,
    );
  }
}

/// 임시 데이터 대신 쓰는 가짜 (배 1척).
Future<VesselData> fakeSample() async => VesselData(vessels: [sampleVessels().first], fromServer: false);
