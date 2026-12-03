// 점검 LAB 챗봇의 자료 모양과 순수 계산. 화면 없이 테스트합니다(test/chat_test.dart).
// 웹 web/src/lib/chat.ts 와 같은 규칙입니다. 바뀌면 두 파일을 함께 고치세요. 주소 · 모양은 docs/api.md 의 POST /chat.

/// 챗봇이 답을 만들며 부른 도구(근거). 예: get_vessel {slug: wind_ctv}
class ToolUse {
  const ToolUse(this.name, this.args);
  final String name;
  final Map<String, dynamic> args;

  factory ToolUse.fromJson(Map<String, dynamic> j) =>
      ToolUse(j['name'] as String? ?? '', (j['args'] as Map?)?.cast<String, dynamic>() ?? const {});
}

/// 화면에 쌓이는 대화 한 줄. role 은 user(사람) · model(챗봇). 챗봇 답에는 부른 도구가 붙습니다.
class ChatLine {
  const ChatLine(this.role, this.text, {this.tools = const []});
  final String role;
  final String text;
  final List<ToolUse> tools;

  bool get isUser => role == 'user';
}

/// 서버 응답(POST /chat)
class ChatReply {
  const ChatReply({required this.reply, required this.tools, required this.model, required this.elapsedMs});
  final String reply;
  final List<ToolUse> tools;
  final String model;
  final int elapsedMs;

  factory ChatReply.fromJson(Map<String, dynamic> j) => ChatReply(
    reply: j['reply'] as String? ?? '',
    tools: [for (final t in (j['tools'] as List? ?? const [])) ToolUse.fromJson(t as Map<String, dynamic>)],
    model: j['model'] as String? ?? '',
    elapsedMs: (j['elapsed_ms'] as num?)?.toInt() ?? 0,
  );
}

/// 서버 약속(docs/api.md): 한 메시지 500자, 대화 20개까지
const int chatMaxLen = 500;
const int chatMaxTurns = 20;

/// 화면의 대화 + 새 질문 → 서버에 보낼 messages.
/// 오래된 것부터 잘라 20개 안으로, 맨 앞이 챗봇 말이면 빼서 늘 사람 질문으로 시작하게 합니다.
List<Map<String, String>> buildChatMessages(List<ChatLine> history, String question) {
  final all = [
    for (final l in history) {'role': l.role, 'text': l.text},
    {'role': 'user', 'text': question},
  ];
  var recent = all.length > chatMaxTurns ? all.sublist(all.length - chatMaxTurns) : all;
  while (recent.length > 1 && recent.first['role'] == 'model') {
    recent = recent.sublist(1);
  }
  return recent;
}

/// 보낼 수 있는 질문인지: 앞뒤 빈칸을 빼고 1~500자. 아니면 null
String? cleanQuestion(String raw) {
  final q = raw.trim();
  return q.isNotEmpty && q.length <= chatMaxLen ? q : null;
}

/// 서버 오류 상태 → 화면 문구. (statusCode 가 null = 서버에 닿지 못함)
String chatErrorText(int? statusCode, String message) {
  if (statusCode == null) return '서버에 연결할 수 없어요. 서버(api)가 켜져 있는지 확인해 주세요.';
  if (statusCode == 503) return '지금은 챗봇을 쓸 수 없어요. (서버에 Gemini 키가 설정되지 않았어요)';
  if (statusCode == 422) return '질문 모양이 맞지 않아요. 500자 안으로 다시 적어 주세요.';
  if (message.isNotEmpty) return message;
  return '답을 받지 못했어요. 잠시 후 다시 시도해 주세요.';
}

/// 챗봇이 부른 도구 → 화면 이름표("배 자료 확인 · 해상풍력 인력이송선")
String toolLabel(ToolUse tool, String? Function(String slug) vesselName) {
  switch (tool.name) {
    case 'list_vessels':
      return '배 5척 목록 확인';
    case 'get_vessel':
      final slug = '${tool.args['slug'] ?? ''}';
      return '배 자료 확인 · ${vesselName(slug) ?? slug}';
    case 'explain_term':
      return '도면 용어집 · ${tool.args['term'] ?? ''}';
  }
  return tool.name;
}

/// 처음 화면의 추천 질문. 고른 배가 있으면 "이 배" 질문으로
List<String> chatSuggestions({String? vesselName}) {
  // 조사(은/는)가 이름 받침에 따라 달라서 문장째 고릅니다
  final (ship, shipTopic) = vesselName != null ? ('이 배', '이 배는') : ('해녀작업지원선', '해녀작업지원선은');
  return ['$shipTopic 어떤 일을 해?', '$ship 가정 치수가 어떻게 돼?', 'GA 도면이 뭐야?', '흘수와 건현은 뭐가 달라?'];
}

/// 답의 마크다운 굵게(**…**) · 제목(#) 표시를 걷어 내고 글만 남깁니다.
String plainText(String reply) => reply
    .replaceAllMapped(RegExp(r'\*\*(.+?)\*\*'), (m) => m[1]!)
    .replaceAll(RegExp(r'^#{1,6}\s+', multiLine: true), '')
    .trim();
