import 'package:flutter/foundation.dart';

import '../api/api_client.dart';
import '../chat.dart';
import 'safe_notifier.dart';

/// 점검 LAB 챗봇의 대화 상태(쌓인 대화 · 보내는 중 · 오류). 웹의 hooks/useChat 과 같은 일.
/// 서버는 [ApiClient.postChat] 으로만 부르고, 대화 자르기 · 오류 문구는 chat.dart 의 순수 함수를 씁니다.
class ChatController extends ChangeNotifier with SafeNotifier {
  ChatController({required this.api});
  final ApiClient api;

  List<ChatLine> lines = [];
  bool sending = false;
  String? error;

  /// "이 배" 가 가리킬 배(이름표). null 이면 배 5척 전체
  String? vesselSlug;
  // 답을 기다리는 동안 대화를 지우면 늦게 온 답을 버리기 위한 번호
  int _round = 0;

  void pickVessel(String? slug) {
    vesselSlug = slug;
    notifyListeners();
  }

  /// 질문을 보냅니다. 실패하면 질문을 대화에서 빼고 false (화면은 입력칸에 질문을 되돌려 다시 보낼 수 있게)
  Future<bool> send(String raw) async {
    final q = cleanQuestion(raw);
    if (q == null || sending) return false;
    final mine = ++_round;
    final before = lines;
    lines = [...before, ChatLine('user', q)];
    sending = true;
    error = null;
    notifyListeners();
    try {
      final res = await api.postChat(buildChatMessages(before, q), vesselSlug: vesselSlug);
      if (isDisposed || mine != _round) return true;
      lines = [...before, ChatLine('user', q), ChatLine('model', res.reply, tools: res.tools)];
      return true;
    } on ApiException catch (e) {
      if (isDisposed || mine != _round) return true;
      lines = before;
      error = chatErrorText(e.statusCode, e.message);
      return false;
    } finally {
      if (!isDisposed && mine == _round) {
        sending = false;
        notifyListeners();
      }
    }
  }

  void reset() {
    _round++;
    lines = [];
    sending = false;
    error = null;
    notifyListeners();
  }
}
