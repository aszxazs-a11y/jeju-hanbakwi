import 'package:flutter_test/flutter_test.dart';
import 'package:jeju_hanbakwi/models/vessel.dart';
import 'package:jeju_hanbakwi/twinships.dart';
import 'package:jeju_hanbakwi/vessels.dart';

import 'vessel_support.dart';

void main() {
  final vessels = sampleVessels();

  test('findVesselBySlug: 이름표로 찾고, 없으면 null', () {
    expect(findVesselBySlug(vessels, 'wind_ctv')?.id, 2);
    expect(findVesselBySlug(vessels, 'nope'), isNull);
  });

  test('formatAssumedSize: 정수는 소수점 없이, 둘 다 없으면 빈 글자', () {
    expect(formatAssumedSize(vessels[0]), '길이 12m · 폭 4.5m (가정)');
    expect(formatAssumedSize(const Vessel(id: 1, slug: 's', name: 'n', role: '', why: '')), '');
    expect(
      formatAssumedSize(const Vessel(id: 1, slug: 's', name: 'n', role: '', why: '', assumedLengthM: 20)),
      '길이 20m (가정)',
    );
  });

  test('twoDigit: 웹 쇼룸과 같은 두 자리 번호', () {
    expect(twoDigit(0), '01');
    expect(twoDigit(9), '10');
  });

  test('vesselAssetPath: 웹 그림 주소를 앱 그림 경로로, 모르는 그림 · 다른 모양은 null', () {
    expect(vesselAssetPath('/images/vessels/wind-ctv.svg'), 'assets/vessels/wind-ctv.svg');
    expect(vesselAssetPath('/images/vessels/unknown.svg'), isNull);
    expect(vesselAssetPath('https://example.com/a.png'), isNull);
    expect(vesselAssetPath(null), isNull);
  });

  test('Vessel.fromJson: 서버 응답 모양을 읽는다 (정수 치수도 double 로)', () {
    final v = Vessel.fromJson(vesselJson(id: 3, slug: 'wind_ctv', name: '해상풍력 인력이송선', length: 20, beam: null));
    expect(v.assumedLengthM, 20.0);
    expect(v.assumedBeamM, isNull);
  });

  test('트윈쉽스 지금: 해마다 카드 3장, 카드마다 https 자료 링크(공식은 홈페이지 제목 위치), 기사 1건 이상', () {
    expect(TwinshipsNow.years.map((y) => y.year), ['2025', '2026']);
    final items = [for (final y in TwinshipsNow.years) ...y.items];
    for (final y in TwinshipsNow.years) {
      expect(y.items.length, 3);
    }
    for (final i in items) {
      expect(i.link.href, startsWith('https://'));
      expect(i.link.label, isNotEmpty);
      if (i.link.kind == NowLinkKind.official) {
        expect(i.link.href, matches(RegExp(r'^https://www\.twinships\.co\.kr/#[a-z]+-title$')));
      }
    }
    expect(items.where((i) => i.link.kind == NowLinkKind.news), isNotEmpty);
  });

  test('트윈쉽스 지금: 영상은 카드의 두 번째 링크로만, 유튜브 영상 주소 (웹과 같은 2개)', () {
    final items = [for (final y in TwinshipsNow.years) ...y.items];
    expect(items.where((i) => i.link.kind == NowLinkKind.video), isEmpty);
    final videos = [for (final i in items) if (i.video != null) i.video!];
    expect(videos.map((v) => v.href), [
      'https://www.youtube.com/watch?v=r0sW7Cnl2Ow',
      'https://www.youtube.com/watch?v=TE3-qnhdssw',
    ]);
    for (final v in videos) {
      expect(v.kind, NowLinkKind.video);
      expect(v.label, contains('트윈쉽스 유튜브'));
    }
  });

  test('vesselShowroomUrl: 웹의 /embed/ship 에 배 이름표를 붙인다', () {
    expect(vesselShowroomUrl('http://10.0.2.2:3000', 'wind_ctv'), 'http://10.0.2.2:3000/embed/ship?slug=wind_ctv');
    final uri = Uri.parse(vesselShowroomUrl('https://example.vercel.app', 'a b&c'));
    expect(uri.path, '/embed/ship');
    expect(uri.queryParameters, {'slug': 'a b&c'});
  });

  test('yachtStudioUrl: 웹의 /embed/yacht (요트 주문제작을 웹뷰로)', () {
    expect(yachtStudioUrl('http://10.0.2.2:3000'), 'http://10.0.2.2:3000/embed/yacht');
    expect(Uri.parse(yachtStudioUrl('https://example.vercel.app')).path, '/embed/yacht');
  });

  test('요트 문의 · 영상 링크는 트윈쉽스 공식 주소(https)', () {
    expect(yachtContact.href, 'https://www.twinships.co.kr/#contact-title');
    expect(Uri.parse(yachtVideo.href).host, 'www.youtube.com');
  });
}
