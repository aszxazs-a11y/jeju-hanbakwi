import 'package:flutter_test/flutter_test.dart';
import 'package:jeju_hanbakwi/api/api_client.dart';
import 'package:jeju_hanbakwi/chat.dart';
import 'package:jeju_hanbakwi/controllers/chat_controller.dart';

/// 서버 대신 미리 정한 답(또는 오류)을 돌려주고, 받은 요청을 기록하는 가짜.
class _ChatApi extends ApiClient {
  _ChatApi(this.answer) : super(baseUrl: 'http://fake');
  final Future<ChatReply> Function() answer;
  final sent = <({List<Map<String, String>> messages, String? slug})>[];

  @override
  Future<ChatReply> postChat(List<Map<String, String>> messages, {String? vesselSlug}) {
    sent.add((messages: messages, slug: vesselSlug));
    return answer();
  }
}

ChatReply _reply(String text) =>
    ChatReply(reply: text, tools: const [ToolUse('get_vessel', {'slug': 'wind_ctv'})], model: 'fake', elapsedMs: 10);

void main() {
  test('질문을 보내면 대화에 쌓이고, 고른 배 이름표를 함께 보낸다', () async {
    final api = _ChatApi(() async => _reply('7m 예요'));
    final c = ChatController(api: api)..pickVessel('wind_ctv');
    expect(await c.send('  이 배 폭은?  '), isTrue);
    expect(api.sent.single.slug, 'wind_ctv');
    expect(api.sent.single.messages, [
      {'role': 'user', 'text': '이 배 폭은?'},
    ]);
    expect(c.lines.map((l) => l.role), ['user', 'model']);
    expect(c.lines.last.tools.single.name, 'get_vessel');
    expect(c.sending, isFalse);
    expect(c.error, isNull);
  });

  test('실패하면 질문을 대화에서 빼고 오류 문구, false (다시 보낼 수 있게)', () async {
    final c = ChatController(api: _ChatApi(() async => throw const ApiException('x', statusCode: 503)));
    expect(await c.send('질문'), isFalse);
    expect(c.lines, isEmpty);
    expect(c.error, contains('Gemini 키'));
    expect(c.sending, isFalse);
  });

  test('빈 질문은 보내지 않고, 지우기는 대화를 비운다', () async {
    final api = _ChatApi(() async => _reply('답'));
    final c = ChatController(api: api);
    expect(await c.send('   '), isFalse);
    expect(api.sent, isEmpty);
    await c.send('질문');
    c.reset();
    expect(c.lines, isEmpty);
  });
}
