import 'package:flutter/foundation.dart';

/// "바다 장면" 탭의 거르기 조건(검색어 · 배 종류).
/// 홈에서 검색하거나 배 카드를 눌러도 이 값을 바꾼 뒤 장면 탭으로 넘어갑니다. (웹의 ?q= · ?vessel= 쿼리와 같은 역할)
class SceneFilterController extends ChangeNotifier {
  String q = '';
  String vessel = ''; // 배 이름표(slug). 비어 있으면 전체

  void set({String? q, String? vessel}) {
    if (q != null) this.q = q.trim();
    if (vessel != null) this.vessel = vessel;
    notifyListeners();
  }

  /// 이미 선택된 배를 다시 누르면 선택이 풀립니다.
  void toggleVessel(String slug) => set(vessel: vessel == slug ? '' : slug);
}
