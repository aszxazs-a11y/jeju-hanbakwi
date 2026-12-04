import 'package:flutter/foundation.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

import '../auth/ai_key_store.dart' show KeyVault;
import '../privacy.dart';
import 'safe_notifier.dart';

/// 챗봇 개인정보 동의 상태. 웹의 hooks/useConsent 와 같은 일.
/// 기록은 기기 저장소([SecureConsentVault])에 두고, 테스트에서는 MemoryKeyVault 를 넣습니다.
class ConsentController extends ChangeNotifier with SafeNotifier {
  ConsentController({required this.vault});
  final KeyVault vault;

  /// 저장소를 다 읽었는지(읽기 전에는 동의 창을 잠깐도 띄우지 않으려고)
  bool loaded = false;
  DateTime? agreedAt;
  bool get agreed => agreedAt != null;

  Future<void> load() async {
    String? raw;
    try {
      raw = await vault.read();
    } catch (_) {
      raw = null; // 저장소를 못 쓰는 기기: 동의를 다시 받음(앱이 죽지 않게)
    }
    agreedAt = parseConsent(raw);
    loaded = true;
    notifyListeners();
  }

  Future<void> agree({DateTime? now}) async {
    final raw = makeConsent(now ?? DateTime.now());
    agreedAt = parseConsent(raw);
    notifyListeners();
    try {
      await vault.write(raw);
    } catch (_) {
      // 저장 못 하면 이번 실행 동안만 기억(다음에 다시 물어봄)
    }
  }

  Future<void> withdraw() async {
    agreedAt = null;
    notifyListeners();
    try {
      await vault.delete();
    } catch (_) {
      // 지울 것이 없음
    }
  }
}

/// 기기 보안 저장소(안드로이드 Keystore · iOS Keychain)에 동의 기록을 둡니다.
class SecureConsentVault implements KeyVault {
  static const _name = 'jeju_hanbakwi_chat_consent';
  final FlutterSecureStorage _storage = const FlutterSecureStorage();

  @override
  Future<String?> read() => _storage.read(key: _name);

  @override
  Future<void> write(String key) => _storage.write(key: _name, value: key);

  @override
  Future<void> delete() => _storage.delete(key: _name);
}
