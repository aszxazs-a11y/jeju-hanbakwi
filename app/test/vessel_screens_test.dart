import 'dart:convert';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:jeju_hanbakwi/api/api_client.dart';
import 'package:jeju_hanbakwi/auth/ai_key_store.dart';
import 'package:jeju_hanbakwi/controllers/vessel_data_controller.dart';
import 'package:jeju_hanbakwi/privacy.dart';
import 'package:jeju_hanbakwi/vessel_app.dart';

import 'vessel_support.dart';

/// 폰 크기(하단 탭)로 내 서비스 앱을 띄웁니다. [consented] 면 챗봇 개인정보 동의를 이미 한 상태로.
Future<void> pumpVesselApp(
  WidgetTester tester,
  VesselFakeApi api, {
  Size size = const Size(400, 2400),
  bool consented = true,
  MemoryKeyVault? vault,
}) async {
  tester.view.physicalSize = size;
  tester.view.devicePixelRatio = 1;
  addTearDown(tester.view.reset);
  final v = vault ?? MemoryKeyVault();
  if (consented) await v.write(makeConsent(DateTime(2026, 12, 4)));
  await tester.pumpWidget(VesselApp(api: api, sampleLoader: fakeSample, consentVault: v));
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

  testWidgets('쇼룸 탭: 제목 · 배 카드 · 서버 표시, 바다 장면 · 해녀 숫자는 없다', (tester) async {
    await pumpVesselApp(tester, VesselFakeApi());
    expect(find.text('만든 사람: 이한길'), findsOneWidget);
    expect(find.text('해녀작업지원선'), findsOneWidget);
    expect(find.text('개념 치수 · 길이 20m · 폭 7m (가정)'), findsOneWidget);
    expect(find.text('● 서버(DB)에서 받은 데이터'), findsOneWidget);
    // 12-07 에 뺀 것: 해녀 숫자 카드
    expect(find.text('공공데이터로 본 제주 바다'), findsNothing);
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
    // 3D · 도면은 웹뷰 화면으로(테스트에는 웹뷰가 없어 누르지는 않음). 주소는 vessels_test 에서 확인
    expect(find.widgetWithText(FilledButton, '3D · 도면 보기'), findsOneWidget);
    expect(find.text('도면 보기 (준비 중)'), findsNothing);
  });

  testWidgets('탭은 웹 메뉴와 같은 세 칸: 쇼룸 · 트윈쉽스 지금 · 전기 관광선', (tester) async {
    await pumpVesselApp(tester, VesselFakeApi());
    expect(find.byType(NavigationDestination), findsNWidgets(3));
    for (final label in ['쇼룸', '트윈쉽스 지금', '전기 관광선']) {
      expect(find.widgetWithText(NavigationDestination, label), findsOneWidget);
    }
  });

  testWidgets('전기 관광선 탭: 웹과 같은 문구 · 3D 로 기본안 보기 · 트윈쉽스 문의, 연락처 입력칸은 없다', (tester) async {
    await pumpVesselApp(tester, VesselFakeApi());
    await tester.tap(find.text('전기 관광선'));
    await tester.pumpAndSettle();
    expect(find.text('JEJU E-LEISURE VESSEL → DESIGN BRIEF'), findsOneWidget);
    expect(find.textContaining('전기 레저 관광선,', findRichText: true), findsOneWidget);
    expect(find.textContaining('설계 의뢰 메모'), findsOneWidget);
    expect(find.textContaining('트윈쉽스 공식 페이지 아님'), findsOneWidget);
    // 개인 요트 문구는 남지 않음(12-08 전면 교체)
    expect(find.textContaining('요트'), findsNothing);
    // 3D · 배치도 · 고른 사양은 웹뷰 화면으로(테스트에는 웹뷰가 없어 누르지는 않음). 주소는 vessels_test 에서 확인
    expect(find.widgetWithText(FilledButton, '3D 로 기본안 보기'), findsOneWidget);
    expect(find.widgetWithText(FilledButton, '트윈쉽스에 문의하기'), findsOneWidget);
    expect(find.textContaining('연락처를 받지 않아요'), findsOneWidget);
    expect(find.byType(TextField), findsNothing);
    // 오른쪽 아래 챗봇은 이 탭에서도 그대로
    expect(find.byIcon(Icons.chat_bubble_outline), findsOneWidget);
  });

  testWidgets('트윈쉽스 지금 탭: 해마다 카드, 카드마다 기사 · 공식 자료 링크 이름표 (배로 잇던 것은 뺌)', (tester) async {
    await pumpVesselApp(tester, VesselFakeApi());
    await tester.tap(find.text('트윈쉽스 지금'));
    await tester.pumpAndSettle();
    expect(find.text('2025'), findsOneWidget);
    expect(find.text('특수목적 선박으로 확장'), findsOneWidget);
    expect(find.text('공식 홈페이지 · 제주의 특수목적 선박'), findsOneWidget);
    // 12-03: 배 상세로 잇던 카드 → 자료 링크(바깥 브라우저는 테스트에서 열지 않음)
    expect(find.text('인력이송선 보기'), findsNothing);
    await tester.scrollUntilVisible(find.text('에너지데일리 · 해녀선 전기선박 인터뷰 (2024-05-03)'), 300);
    expect(find.byIcon(Icons.newspaper), findsOneWidget);
    // 12-04: 공식 유튜브 영상은 카드 안의 따로 누르는 버튼(▶) 두 개
    await tester.scrollUntilVisible(find.text('트윈쉽스 유튜브 · 전기추진 쌍동선 BETA 6 (2024년 5월)'), 300);
    expect(find.widgetWithText(OutlinedButton, '트윈쉽스 유튜브 · 전기추진 쌍동선 BETA 6 (2024년 5월)'), findsOneWidget);
    expect(find.widgetWithText(OutlinedButton, '트윈쉽스 유튜브 · 3D 스캔 역설계 영상 (2025년 8월)'), findsOneWidget);
    expect(find.byIcon(Icons.play_circle_outline), findsNWidgets(2));
  });

  testWidgets('동그라미 챗봇: 쇼룸에서 열면 배 5척 기준, 추천 질문을 보내면 근거 이름표와 답', (tester) async {
    final api = VesselFakeApi();
    await pumpVesselApp(tester, api);
    expect(find.text('점검 LAB'), findsNothing); // 12-03: 탭 칸 대신 동그라미 버튼
    await tester.tap(find.byType(FloatingActionButton));
    await tester.pumpAndSettle();
    expect(find.text('배 설계 도우미'), findsOneWidget);
    expect(find.text('배 5척 · 개념 도면'), findsOneWidget);
    await tester.tap(find.text('해녀작업지원선은 어떤 일을 해?'));
    await tester.pumpAndSettle();
    expect(api.chatSent.single.single['text'], '해녀작업지원선은 어떤 일을 해?');
    expect(find.text('배 자료 확인 · 해상풍력 인력이송선 CTV'), findsOneWidget);
    expect(find.text('가정 폭은 7m 예요.'), findsOneWidget); // 마크다운 ** 는 걷어 냄
  });

  testWidgets('처음 연 챗봇은 개인정보 동의 창부터: 체크해야 시작, 동의 전에는 아무것도 보내지 않음', (tester) async {
    final api = VesselFakeApi();
    final vault = MemoryKeyVault();
    await pumpVesselApp(tester, api, consented: false, vault: vault);
    await tester.tap(find.byType(FloatingActionButton));
    await tester.pumpAndSettle();
    expect(find.text('개인정보 수집 · 이용 동의'), findsOneWidget);
    expect(find.text('국외 이전'), findsOneWidget);
    expect(find.text('해녀작업지원선은 어떤 일을 해?'), findsNothing); // 추천 질문 · 입력칸 없음
    expect(find.byType(TextField), findsNothing);

    // 체크 전에는 '동의하고 시작'이 눌리지 않음
    final start = find.widgetWithText(FilledButton, '동의하고 시작');
    expect(tester.widget<FilledButton>(start).onPressed, isNull);
    await tester.tap(find.byType(Checkbox));
    await tester.pump();
    await tester.tap(start);
    await tester.pumpAndSettle();

    expect(find.text('해녀작업지원선은 어떤 일을 해?'), findsOneWidget);
    expect(parseConsent(await vault.read()), isNotNull); // 기기에 남음
    expect(api.chatSent, isEmpty);
  });

  testWidgets('동의하지 않으면 챗봇만 닫히고, ⓘ 의 동의 철회로 다시 동의 창', (tester) async {
    final vault = MemoryKeyVault();
    await pumpVesselApp(tester, VesselFakeApi(), consented: false, vault: vault);
    await tester.tap(find.byType(FloatingActionButton));
    await tester.pumpAndSettle();
    await tester.tap(find.text('동의하지 않음'));
    await tester.pumpAndSettle();
    expect(find.text('개인정보 수집 · 이용 동의'), findsNothing);
    expect(find.text('해녀작업지원선'), findsOneWidget); // 쇼룸은 그대로
    expect(await vault.read(), isNull);

    // 다시 열어 동의한 뒤, ⓘ → 동의 철회
    await tester.tap(find.byType(FloatingActionButton));
    await tester.pumpAndSettle();
    await tester.tap(find.byType(Checkbox));
    await tester.pump();
    await tester.tap(find.widgetWithText(FilledButton, '동의하고 시작'));
    await tester.pumpAndSettle();
    await tester.tap(find.byTooltip('개인정보 · 동의 철회'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('동의 철회'));
    await tester.pumpAndSettle();
    expect(find.text('개인정보 수집 · 이용 동의'), findsOneWidget);
    expect(await vault.read(), isNull);
  });

  testWidgets('배 상세에서 연 챗봇은 그 배를 "이 배" 로', (tester) async {
    await pumpVesselApp(tester, VesselFakeApi());
    await tester.tap(find.text('해상풍력 인력이송선 CTV'));
    await tester.pumpAndSettle();
    await tester.tap(find.byType(FloatingActionButton));
    await tester.pumpAndSettle();
    expect(find.text('지금 보는 배 · 해상풍력 인력이송선 CTV'), findsOneWidget);
    expect(find.text('이 배는 어떤 일을 해?'), findsOneWidget);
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
