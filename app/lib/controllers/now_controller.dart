import 'package:flutter/foundation.dart';

import '../api/api_client.dart';
import '../twinships.dart';
import 'safe_notifier.dart';

/// "트윈쉽스 지금" 카드를 서버(GET /now)에서 커서로 나눠 받습니다. (웹의 useNowItems 와 같은 일)
/// - 처음 요청은 cursor 없이. nextCursor 가 null 이면 '더 보기' 를 숨깁니다.
/// - '더 보기' 를 빠르게 두 번 눌러도 요청은 하나만 가고, 같은 번호는 두 번 붙지 않습니다.
/// - 서버에 닿지 못하면 화면이 비지 않도록 처음 카드 6장(TwinshipsNow.fallbackItems)으로 보여 주고 [error] 로 알립니다.
class NowController extends ChangeNotifier with SafeNotifier {
  NowController({required this.api});

  final ApiClient api;

  bool loading = true;
  List<NowItem> items = TwinshipsNow.fallbackItems; // 받기 전에도 빈 화면이 되지 않게
  bool fromServer = false;
  String? error; // 처음 묶음을 못 받은 까닭 (처음 카드를 보여 줄 때)
  int? nextCursor;
  bool loadingMore = false;
  String? moreError; // 더 보기 실패 (받은 카드는 그대로 둠)

  bool get hasMore => fromServer && nextCursor != null;

  Future<void> load() async {
    loading = true;
    notifyListeners();
    try {
      final page = await api.getNow();
      if (isDisposed) return;
      items = page.items;
      nextCursor = page.nextCursor;
      fromServer = true;
      error = null;
    } on ApiException catch (e) {
      if (isDisposed) return;
      items = TwinshipsNow.fallbackItems;
      nextCursor = null;
      fromServer = false;
      error = e.message;
    }
    loading = false;
    notifyListeners();
  }

  Future<void> loadMore() async {
    if (!hasMore || loadingMore) return; // 진행 중이면 두 번째 누름은 무시
    loadingMore = true;
    moreError = null;
    notifyListeners();
    try {
      final page = await api.getNow(cursor: nextCursor);
      if (isDisposed) return;
      final seen = items.map((i) => i.id).toSet();
      items = [...items, ...page.items.where((i) => !seen.contains(i.id))];
      nextCursor = page.nextCursor;
    } on ApiException catch (e) {
      if (isDisposed) return;
      moreError = e.message;
    }
    loadingMore = false;
    notifyListeners();
  }
}
