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

  test('트윈쉽스 지금: 해마다 카드 3장, 배로 이어지는 카드 3장은 실제 배 이름표를 가리킨다', () {
    const slugs = {'haenyeo_support', 'floating_shelter', 'debris_drone', 'wind_ctv', 'electric_yacht'};
    expect(TwinshipsNow.years.map((y) => y.year), ['2025', '2026']);
    final actions = [for (final y in TwinshipsNow.years) ...y.items.map((i) => i.action).whereType<NowAction>()];
    for (final y in TwinshipsNow.years) {
      expect(y.items.length, 3);
    }
    expect(actions.length, 3); // 웹과 같음 (보기 방식 카드는 12-02 에 뺌)
    for (final a in actions) {
      expect(slugs, contains(a.slug));
    }
  });
}
