import 'package:flutter_test/flutter_test.dart';
import 'package:jeju_hanbakwi/models/vessel.dart';
import 'package:jeju_hanbakwi/vessels.dart';

import 'vessel_support.dart';

void main() {
  final vessels = sampleVessels();
  final scenes = sampleScenes();

  group('filterScenes (웹 scenes.ts 와 같은 규칙)', () {
    test('조건이 없으면 전부', () {
      expect(filterScenes(scenes, vessels).length, scenes.length);
    });

    test('배 이름표로 그 배의 장면만', () {
      final only = filterScenes(scenes, vessels, vessel: 'wind_ctv');
      expect(only.map((s) => s.id), [3]);
    });

    test('검색어는 제목 · 포구 · 주소 · 한 줄에서 대소문자 없이 찾는다', () {
      expect(filterScenes(scenes, vessels, q: '하도').map((s) => s.id), [1]);
      expect(filterScenes(scenes, vessels, q: '  구좌읍 ').map((s) => s.id), [1, 2]);
      expect(filterScenes(scenes, vessels, q: 'CTV').map((s) => s.id), [3]);
    });

    test('배와 검색어를 함께 걸면 둘 다 맞는 것만', () {
      expect(filterScenes(scenes, vessels, vessel: 'haenyeo_support', q: '김녕').map((s) => s.id), [2]);
    });

    test('없는 배 이름표면 빈 목록', () {
      expect(filterScenes(scenes, vessels, vessel: 'nope'), isEmpty);
    });
  });

  test('countScenesByVessel: 배마다 장면 수', () {
    expect(countScenesByVessel(scenes), {1: 2, 2: 1});
  });

  test('previewScenes: 배마다 첫 장면 하나씩, 장면 없는 배는 건너뜀', () {
    final extra = [...vessels, const Vessel(id: 9, slug: 'x', name: '없는 배', role: '', why: '')];
    expect(previewScenes(scenes, extra).map((s) => s.id), [1, 3]);
  });

  test('formatAssumedSize: 정수는 소수점 없이, 둘 다 없으면 빈 글자', () {
    expect(formatAssumedSize(vessels[0]), '길이 12m · 폭 4.5m (가정)');
    expect(formatAssumedSize(const Vessel(id: 1, slug: 's', name: 'n', role: '', why: '')), '');
    expect(
      formatAssumedSize(const Vessel(id: 1, slug: 's', name: 'n', role: '', why: '', assumedLengthM: 20)),
      '길이 20m (가정)',
    );
  });

  test('formatLatLng: 소수 4자리', () {
    expect(formatLatLng(33.53251, 126.885), '33.5325, 126.8850');
  });

  test('vesselAssetPath: 웹 그림 주소를 앱 그림 경로로, 모르는 그림 · 다른 모양은 null', () {
    expect(vesselAssetPath('/images/vessels/wind-ctv.svg'), 'assets/vessels/wind-ctv.svg');
    expect(vesselAssetPath('/images/vessels/unknown.svg'), isNull);
    expect(vesselAssetPath('https://example.com/a.png'), isNull);
    expect(vesselAssetPath(null), isNull);
  });

  test('Vessel · Scene.fromJson: 서버 응답 모양을 읽는다 (정수 치수도 double 로)', () {
    final v = Vessel.fromJson(vesselJson(id: 3, slug: 'wind_ctv', name: '해상풍력 인력이송선', length: 20, beam: null));
    expect(v.assumedLengthM, 20.0);
    expect(v.assumedBeamM, isNull);
    final s = Scene.fromJson(sceneJson(id: 5, vesselId: 3, title: '제목'));
    expect(s.vesselId, 3);
    expect(s.lat, closeTo(33.5, 0.01));
  });
}
