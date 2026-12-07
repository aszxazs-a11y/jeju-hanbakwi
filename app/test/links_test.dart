import 'package:flutter_test/flutter_test.dart';
import 'package:jeju_hanbakwi/links.dart';

void main() {
  group('safeLink', () {
    test('https 주소만 연다', () {
      expect(safeLink('https://www.twinships.co.kr/')?.host, 'www.twinships.co.kr');
      expect(safeLink('  https://www.youtube.com/watch?v=abc ')?.host, 'www.youtube.com');
    });

    test('전화 · 다른 앱 · 스크립트 · http · 빈 값은 열지 않는다', () {
      for (final bad in ['tel:112', 'intent://x#Intent;end', 'javascript:alert(1)', 'http://example.com', 'https://', '', '   ', null]) {
        expect(safeLink(bad), isNull, reason: '$bad');
      }
    });
  });

  group('isSameSite', () {
    final home = Uri.parse('https://web.example.app/embed/ship?slug=wind_ctv');

    test('우리 웹 안의 이동은 웹뷰 안에서', () {
      expect(isSameSite(home, Uri.parse('https://web.example.app/privacy')), isTrue);
      expect(isSameSite(home, Uri.parse('about:blank')), isTrue);
    });

    test('다른 사이트 · 다른 스킴 · 다른 포트는 웹뷰 밖으로', () {
      expect(isSameSite(home, Uri.parse('https://www.twinships.co.kr/')), isFalse);
      expect(isSameSite(home, Uri.parse('http://web.example.app/')), isFalse);
      expect(isSameSite(home, Uri.parse('https://web.example.app:8443/')), isFalse);
      expect(isSameSite(home, Uri.parse('tel:112')), isFalse);
    });
  });
}
