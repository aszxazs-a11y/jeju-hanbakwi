import 'dart:convert';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:jeju_hanbakwi/api/api_client.dart';
import 'package:jeju_hanbakwi/controllers/scene_data_controller.dart';
import 'package:jeju_hanbakwi/vessel_app.dart';

import 'vessel_support.dart';

/// 폰 크기(하단 탭)로 내 서비스 앱을 띄웁니다.
Future<void> pumpVesselApp(WidgetTester tester, VesselFakeApi api, {Size size = const Size(400, 2400)}) async {
  tester.view.physicalSize = size;
  tester.view.devicePixelRatio = 1;
  addTearDown(tester.view.reset);
  await tester.pumpWidget(VesselApp(api: api, sampleLoader: fakeSample));
  await tester.pumpAndSettle();
}

void main() {
  group('ApiClient: 특수선 주소', () {
    test('getVessels · getAllScenes 는 /vessels · /scenes?size=50 을 부르고 목록을 읽는다', () async {
      final calls = <Uri>[];
      final api = ApiClient(
        baseUrl: 'http://fake',
        client: MockClient((req) async {
          calls.add(req.url);
          final body = req.url.path == '/vessels'
              ? [vesselJson(id: 1, slug: 'a', name: '배')]
              : {
                  'items': [sceneJson(id: 1, vesselId: 1, title: '장면')],
                  'total': 1,
                  'page': 1,
                  'size': 50,
                };
          return http.Response.bytes(utf8.encode(jsonEncode(body)), 200);
        }),
      );
      expect((await api.getVessels()).single.name, '배');
      expect((await api.getAllScenes()).single.title, '장면');
      expect(calls.map((u) => u.toString()), ['http://fake/vessels', 'http://fake/scenes?size=50']);
    });
  });

  group('SceneDataController', () {
    test('서버에서 받으면 fromServer 이고 오류 없음', () async {
      final c = SceneDataController(api: VesselFakeApi(), sampleLoader: fakeSample);
      await c.load();
      expect(c.fromServer, isTrue);
      expect(c.error, isNull);
      expect(c.scenes.length, 3);
    });

    test('서버에 닿지 못하면 임시 데이터로 바꾸고 까닭을 남긴다(앱이 죽지 않음)', () async {
      final c = SceneDataController(api: VesselFakeApi(fail: true), sampleLoader: fakeSample);
      await c.load();
      expect(c.loading, isFalse);
      expect(c.fromServer, isFalse);
      expect(c.error, contains('서버에 연결할 수 없어요'));
      expect(c.scenes.length, 1);
    });

    test('앱에 넣은 임시 데이터 JSON 이 모두 읽힌다 (배 5척 · 장면 20곳)', () async {
      // rootBundle 대신 같은 파일을 직접 읽어 모양만 확인합니다.
      final vessels = jsonDecode(File('assets/data/sample-vessels.json').readAsStringSync()) as List;
      final scenes = jsonDecode(File('assets/data/sample-scenes.json').readAsStringSync()) as List;
      expect(vessels.length, 5);
      expect(scenes.length, 20);
    });
  });

  testWidgets('홈: 제목 · 해녀 숫자 · 배 카드 · 서버 표시가 보인다', (tester) async {
    await pumpVesselApp(tester, VesselFakeApi());
    expect(find.text('만든 사람: 이한길'), findsOneWidget);
    expect(find.text('공공데이터로 본 제주 바다'), findsOneWidget);
    expect(find.text('해녀작업지원선'), findsWidgets); // 배 카드 + 장면 카드 꼬리표
    expect(find.text('장면 2곳'), findsOneWidget);
    expect(find.text('● 서버(DB)에서 받은 데이터'), findsOneWidget);
  });

  testWidgets('홈: 배 카드를 누르면 바다 장면 탭이 그 배로 걸러져 열린다', (tester) async {
    await pumpVesselApp(tester, VesselFakeApi());
    await tester.tap(find.text('장면 1곳')); // CTV 카드
    await tester.pumpAndSettle();
    expect(find.text('총 1곳'), findsOneWidget);
    expect(find.text('한림 앞바다 · CTV'), findsOneWidget);
    expect(find.text('하도 앞바다 · 해녀작업지원선'), findsNothing);
    // 고른 배의 "왜 필요한가" 설명이 보인다
    expect(find.text('해상풍력 인력이송선 CTV 이 필요한 까닭'), findsOneWidget);
  });

  testWidgets('장면 탭: 검색어로 거르고, 결과가 없으면 안내', (tester) async {
    await pumpVesselApp(tester, VesselFakeApi());
    await tester.tap(find.text('바다 장면'));
    await tester.pumpAndSettle();
    expect(find.text('총 3곳'), findsOneWidget);

    final field = find.byType(TextField).last;
    await tester.enterText(field, '김녕');
    await tester.testTextInput.receiveAction(TextInputAction.search);
    await tester.pumpAndSettle();
    expect(find.text('총 1곳'), findsOneWidget);

    await tester.enterText(field, '없는마을');
    await tester.testTextInput.receiveAction(TextInputAction.search);
    await tester.pumpAndSettle();
    expect(find.textContaining('조건에 맞는 장면이 없어요'), findsOneWidget);
  });

  testWidgets('장면 카드를 누르면 상세: 배 설명 · 가정 치수 · 가상 위치 안내', (tester) async {
    await pumpVesselApp(tester, VesselFakeApi());
    await tester.tap(find.text('바다 장면'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('김녕 앞바다 · 해녀작업지원선'));
    await tester.pumpAndSettle();
    expect(find.text('김녕항 · 동부'), findsOneWidget);
    expect(find.text('개념 치수: 길이 12m · 폭 4.5m (가정)'), findsOneWidget);
    expect(find.textContaining('실제 어장 좌표 아님'), findsOneWidget);
    expect(find.text('도면 보기 (준비 중)'), findsOneWidget);
  });

  testWidgets('서버가 꺼져 있으면 임시 데이터와 그 사실을 보여 준다', (tester) async {
    await pumpVesselApp(tester, VesselFakeApi(fail: true));
    expect(find.textContaining('● 임시 데이터로 보여 주는 중'), findsOneWidget);
    expect(find.text('해녀작업지원선'), findsWidgets); // 배 카드 + 장면 카드 꼬리표
  });

  testWidgets('넓은 화면(웹): 왼쪽 메뉴로 바뀌고 깨지지 않는다', (tester) async {
    await pumpVesselApp(tester, VesselFakeApi(), size: const Size(1280, 2400));
    expect(find.byType(NavigationRail), findsOneWidget);
    expect(find.byType(NavigationBar), findsNothing);
    await tester.tap(find.text('바다 장면'));
    await tester.pumpAndSettle();
    expect(find.text('총 3곳'), findsOneWidget);
  });
}
