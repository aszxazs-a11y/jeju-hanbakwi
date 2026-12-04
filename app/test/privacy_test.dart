import 'package:flutter_test/flutter_test.dart';
import 'package:jeju_hanbakwi/auth/ai_key_store.dart';
import 'package:jeju_hanbakwi/controllers/consent_controller.dart';
import 'package:jeju_hanbakwi/privacy.dart';

void main() {
  test('동의 기록: 만든 것을 다시 읽고, 없음 · 깨짐 · 옛 버전은 동의 안 한 것', () {
    final raw = makeConsent(DateTime.utc(2026, 12, 4, 1, 2, 3));
    expect(parseConsent(raw), DateTime.utc(2026, 12, 4, 1, 2, 3));
    expect(parseConsent(null), isNull);
    expect(parseConsent('{깨짐'), isNull);
    expect(parseConsent('{"version":"2000-01-01","agreedAt":"2026-12-04T00:00:00Z"}'), isNull);
    expect(parseConsent('{"version":"$consentVersion"}'), isNull);
  });

  test('동의서는 웹과 같은 다섯 줄(항목 · 목적 · 기간 · 국외 이전 · 거부 권리)', () {
    expect(consentItems.map((i) => i.label), ['수집 항목', '이용 목적', '보관 기간', '국외 이전', '거부할 권리']);
    expect(privacyUrl('https://web.example'), 'https://web.example/privacy');
  });

  group('ConsentController', () {
    test('저장소에서 읽고, 동의 · 철회가 저장소에 남는다', () async {
      final vault = MemoryKeyVault();
      final c = ConsentController(vault: vault);
      await c.load();
      expect(c.loaded, isTrue);
      expect(c.agreed, isFalse);
      await c.agree(now: DateTime.utc(2026, 12, 4));
      expect(c.agreed, isTrue);
      expect(parseConsent(await vault.read()), DateTime.utc(2026, 12, 4));
      await c.withdraw();
      expect(c.agreed, isFalse);
      expect(await vault.read(), isNull);
    });

    test('저장소가 고장 나도 앱이 죽지 않고 동의를 다시 받는다', () async {
      final c = ConsentController(vault: _BrokenVault());
      await c.load();
      expect(c.loaded, isTrue);
      expect(c.agreed, isFalse);
      await c.agree();
      expect(c.agreed, isTrue); // 이번 실행 동안은 기억
    });
  });
}

class _BrokenVault implements KeyVault {
  @override
  Future<String?> read() => Future.error(Exception('저장소 없음'));
  @override
  Future<void> write(String key) => Future.error(Exception('저장소 없음'));
  @override
  Future<void> delete() => Future.error(Exception('저장소 없음'));
}
