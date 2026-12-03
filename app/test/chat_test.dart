import 'package:flutter_test/flutter_test.dart';
import 'package:jeju_hanbakwi/chat.dart';

/// 점검 LAB 챗봇의 순수 계산 (웹 chat.test.ts 와 같은 약속)
void main() {
  test('새 질문을 붙이고, 부른 도구 같은 화면용 정보는 빼서 보낸다', () {
    final history = [
      const ChatLine('user', '안녕'),
      const ChatLine('model', '안녕하세요', tools: [ToolUse('list_vessels', {})]),
    ];
    expect(buildChatMessages(history, 'GM이 뭐야?'), [
      {'role': 'user', 'text': '안녕'},
      {'role': 'model', 'text': '안녕하세요'},
      {'role': 'user', 'text': 'GM이 뭐야?'},
    ]);
  });

  test('대화가 길면 오래된 것부터 잘라 20개 안, 늘 사람 질문으로 시작', () {
    final history = [for (var i = 0; i < 30; i++) ChatLine(i.isOdd ? 'model' : 'user', '$i')];
    final out = buildChatMessages(history, '마지막');
    expect(out.length, lessThanOrEqualTo(chatMaxTurns));
    expect(out.first['role'], 'user');
    expect(out.last, {'role': 'user', 'text': '마지막'});
  });

  test('빈 질문 · 너무 긴 질문은 보내지 않는다', () {
    expect(cleanQuestion('  배 길이?  '), '배 길이?');
    expect(cleanQuestion('   '), isNull);
    expect(cleanQuestion('가' * (chatMaxLen + 1)), isNull);
  });

  test('서버 상태마다 알맞은 오류 문구', () {
    expect(chatErrorText(null, ''), contains('서버에 연결할 수 없어요'));
    expect(chatErrorText(503, 'x'), contains('Gemini 키'));
    expect(chatErrorText(502, 'Gemini 사용량 한도를 넘었어요.'), 'Gemini 사용량 한도를 넘었어요.');
    expect(chatErrorText(422, ''), contains('500자'));
  });

  test('응답 읽기 · 도구 이름표 · 마크다운 걷기 · 추천 질문', () {
    final r = ChatReply.fromJson({
      'reply': '**폭**은 7m',
      'tools': [
        {'name': 'get_vessel', 'args': {'slug': 'wind_ctv'}},
      ],
      'model': 'm',
      'elapsed_ms': 1200,
    });
    expect(r.tools.single.name, 'get_vessel');
    String? name(String s) => s == 'wind_ctv' ? '해상풍력 인력이송선' : null;
    expect(toolLabel(r.tools.single, name), '배 자료 확인 · 해상풍력 인력이송선');
    expect(toolLabel(const ToolUse('get_vessel', {'slug': 'nope'}), name), '배 자료 확인 · nope');
    expect(toolLabel(const ToolUse('explain_term', {'term': 'GM'}), name), '도면 용어집 · GM');
    expect(plainText('## 답\n${r.reply}'), '답\n폭은 7m');
    expect(chatSuggestions(vesselName: '해상풍력 인력이송선').first, contains('이 배'));
    expect(chatSuggestions().first, '해녀작업지원선은 어떤 일을 해?');
  });
}
