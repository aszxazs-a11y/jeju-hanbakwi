import 'dart:convert';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:jeju_hanbakwi/api/api_client.dart';
import 'package:jeju_hanbakwi/controllers/vessel_data_controller.dart';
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
  test('ApiClient.getVessels 는 /vessels 를 부르고 목록을 읽는다', () async {
    final calls = <Uri>[];
    final api = ApiClient(
      baseUrl: 'http://fake',
      client: MockClient((req) async {
        calls.add(req.url);
        return http.Response.bytes(utf8.encode(jsonEncode([vesselJson(id: 1, slug: 'a', name: '배')])), 200);
      }),
    );
    expect((await api.getVessels()).single.name, '배');
    expect(calls.map((u) => u.toString()), ['http://fake/vessels']);
  });

  group('VesselDataController', () {
    test('서버에서 받으면 fromServer 이고 오류 없음', () async {
      final c = VesselDataController(api: VesselFakeApi(), sampleLoader: fakeSample);
      await c.load();
      expect(c.fromServer, isTrue);
      expect(c.error, isNull);
      expect(c.vessels.length, 2);
    });

    test('서버에 닿지 못하면 임시 데이터로 바꾸고 까닭을 남긴다(앱이 죽지 않음)', () async {
      final c = VesselDataController(api: VesselFakeApi(fail: true), sampleLoader: fakeSample);
      await c.load();
      expect(c.loading, isFalse);
      expect(c.fromServer, isFalse);
      expect(c.error, contains('서버에 연결할 수 없어요'));
      expect(c.vessels.length, 1);
    });

    test('앱에 넣은 임시 데이터 JSON 이 읽힌다 (배 5척)', () {
      // rootBundle 대신 같은 파일을 직접 읽어 모양만 확인합니다.
      final vessels = jsonDecode(File('assets/data/sample-vessels.json').readAsStringSync()) as List;
      expect(vessels.length, 5);
    });
  });

  testWidgets('쇼룸 탭: 제목 · 배 카드 · 해녀 숫자 · 서버 표시, 바다 장면은 없다', (tester) async {
    await pumpVesselApp(tester, VesselFakeApi());
    expect(find.text('만든 사람: 이한길'), findsOneWidget);
    expect(find.text('해녀작업지원선'), findsOneWidget);
    expect(find.text('개념 치수 · 길이 20m · 폭 7m (가정)'), findsOneWidget);
    expect(find.text('공공데이터로 본 제주 바다'), findsOneWidget);
    expect(find.text('● 서버(DB)에서 받은 데이터'), findsOneWidget);
    // 12-02 에 뺀 것: 바다 장면 탭 · 마을 검색 · 장면 미리보기 · 장면 수
    expect(find.text('바다 장면'), findsNothing);
    expect(find.byType(TextField), findsNothing);
    expect(find.textContaining('장면'), findsNothing);
  });

  testWidgets('배 카드를 누르면 배 상세: 하는 일 · 왜 필요한가 · 개념 치수', (tester) async {
    await pumpVesselApp(tester, VesselFakeApi());
    await tester.tap(find.text('해상풍력 인력이송선 CTV'));
    await tester.pumpAndSettle();
    expect(find.text('CONCEPT · 학습용'), findsOneWidget);
    expect(find.text('해상풍력 인력이송선 CTV 이 하는 일'), findsOneWidget);
    expect(find.textContaining('해상풍력 인력이송선 CTV 이 필요한 까닭', findRichText: true), findsOneWidget);
    expect(find.text('개념 치수 · 길이 20m · 폭 7m (가정)'), findsOneWidget);
    expect(find.text('도면 보기 (준비 중)'), findsOneWidget);
  });

  testWidgets('트윈쉽스 지금 탭: 해마다 카드, 배 카드를 누르면 그 배 상세로', (tester) async {
    await pumpVesselApp(tester, VesselFakeApi());
    await tester.tap(find.text('트윈쉽스 지금'));
    await tester.pumpAndSettle();
    expect(find.text('2025'), findsOneWidget);
    expect(find.text('특수목적 선박으로 확장'), findsOneWidget);
    // 보기 방식으로 잇던 카드는 웹과 함께 뺌
    expect(find.textContaining('웹 쇼룸'), findsNothing);
    await tester.tap(find.text('인력이송선 보기'));
    await tester.pumpAndSettle();
    expect(find.textContaining('해상풍력 인력이송선 CTV 이 필요한 까닭', findRichText: true), findsOneWidget);
  });

  testWidgets('서버가 꺼져 있으면 임시 데이터와 그 사실을 보여 준다', (tester) async {
    await pumpVesselApp(tester, VesselFakeApi(fail: true));
    expect(find.textContaining('● 임시 데이터로 보여 주는 중'), findsOneWidget);
    expect(find.text('해녀작업지원선'), findsOneWidget);
  });

  testWidgets('넓은 화면(웹): 왼쪽 메뉴로 바뀌고 깨지지 않는다', (tester) async {
    await pumpVesselApp(tester, VesselFakeApi(), size: const Size(1280, 2400));
    expect(find.byType(NavigationRail), findsOneWidget);
    expect(find.byType(NavigationBar), findsNothing);
    await tester.tap(find.text('트윈쉽스 지금'));
    await tester.pumpAndSettle();
    expect(find.text('특수목적 선박으로 확장'), findsOneWidget);
  });
}
