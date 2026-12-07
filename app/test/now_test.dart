import 'dart:async';
import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:jeju_hanbakwi/api/api_client.dart';
import 'package:jeju_hanbakwi/auth/ai_key_store.dart';
import 'package:jeju_hanbakwi/controllers/now_controller.dart';
import 'package:jeju_hanbakwi/models/cursor_page.dart';
import 'package:jeju_hanbakwi/privacy.dart';
import 'package:jeju_hanbakwi/twinships.dart';
import 'package:jeju_hanbakwi/vessel_app.dart';

import 'vessel_support.dart';

/// 트윈쉽스 지금 카드 (12-07, GET /now · 커서 페이징 · 관리자가 고침). 수업 D6-2 체크리스트를 앱에서 확인합니다.

Map<String, dynamic> nowJson(int id, {String year = '2026', bool video = false}) => {
  'id': id,
  'year': year,
  'tag': 'TAG$id',
  'title': '카드 $id',
  'body': '설명 $id',
  'link': {'href': 'https://example.com/$id', 'kind': 'news', 'label': '기사 $id'},
  'video': video ? {'href': 'https://youtu.be/$id', 'kind': 'video', 'label': '영상 $id'} : null,
};

/// 묶음마다 미리 정한 카드를 주는 가짜 서버. 받은 cursor 를 기록합니다.
class PagedNowApi extends VesselFakeApi {
  PagedNowApi(this.pages);
  final Map<int?, CursorPage<NowItem>> pages; // cursor → 묶음
  final cursors = <int?>[];
  Completer<void>? gate; // 있으면 이것이 끝날 때까지 응답을 늦춤(빠르게 두 번 누르기 시험)
  bool failMore = false;

  @override
  Future<CursorPage<NowItem>> getNow({int? cursor, int size = 20}) async {
    cursors.add(cursor);
    if (gate != null) await gate!.future;
    if (cursor != null && failMore) throw const ApiException('잠시 연결이 끊겼어요.');
    return pages[cursor]!;
  }
}

CursorPage<NowItem> page(List<int> ids, int? next) =>
    CursorPage(items: [for (final id in ids) NowItem.fromJson(nowJson(id))], nextCursor: next);

void main() {
  test('NowItem.fromJson: 링크 · 영상 묶음을 읽고, 모르는 링크 종류는 공식 자료로', () {
    final item = NowItem.fromJson(nowJson(3, video: true));
    expect(item.id, 3);
    expect(item.link.kind, NowLinkKind.news);
    expect(item.video?.kind, NowLinkKind.video);
    final odd = NowItem.fromJson({...nowJson(4), 'link': {'href': 'https://a.b', 'kind': 'blog', 'label': 'x'}});
    expect(odd.link.kind, NowLinkKind.official);
  });

  test('처음 카드 6장은 DB 와 같은 번호 1~6, 연도별로 3장씩', () {
    final items = TwinshipsNow.fallbackItems;
    expect(items.map((i) => i.id), [1, 2, 3, 4, 5, 6]);
    expect(groupByYear(items).map((y) => (y.year, y.label, y.items.length)), [
      ('2025', '기반을 쌓은 해', 3),
      ('2026', '실행으로 옮기는 해', 3),
    ]);
  });

  test('ApiClient.getNow: 처음에는 cursor 없이, 다음에는 받은 next_cursor 그대로', () async {
    final calls = <Uri>[];
    final api = ApiClient(
      baseUrl: 'http://fake',
      client: MockClient((req) async {
        calls.add(req.url);
        final body = {'items': [nowJson(1)], 'next_cursor': 1, 'total': 2};
        return http.Response.bytes(utf8.encode(jsonEncode(body)), 200);
      }),
    );
    final first = await api.getNow();
    await api.getNow(cursor: first.nextCursor);
    expect(calls.map((u) => u.toString()), ['http://fake/now?size=20', 'http://fake/now?size=20&cursor=1']);
  });

  group('NowController', () {
    test('끝까지 더 보기 하면 겹침 · 빠짐 없이 모두, 끝나면 더 보기 숨김', () async {
      final api = PagedNowApi({null: page([1, 2], 2), 2: page([3, 4], 4), 4: page([5], null)});
      final c = NowController(api: api);
      await c.load();
      expect(c.fromServer, isTrue);
      expect(c.hasMore, isTrue);
      await c.loadMore();
      await c.loadMore();
      expect(c.items.map((i) => i.id), [1, 2, 3, 4, 5]);
      expect(c.hasMore, isFalse);
      expect(api.cursors, [null, 2, 4]);
    });

    test('더 보기를 빠르게 두 번 눌러도 요청은 하나', () async {
      final api = PagedNowApi({null: page([1, 2], 2), 2: page([3], null)});
      final c = NowController(api: api);
      await c.load();
      api.gate = Completer();
      final a = c.loadMore();
      final b = c.loadMore(); // 진행 중 → 무시
      api.gate!.complete();
      await Future.wait([a, b]);
      expect(api.cursors, [null, 2]);
      expect(c.items.map((i) => i.id), [1, 2, 3]);
    });

    test('같은 번호가 다시 와도 두 번 붙지 않는다', () async {
      final api = PagedNowApi({null: page([1, 2], 2), 2: page([2, 3], null)});
      final c = NowController(api: api);
      await c.load();
      await c.loadMore();
      expect(c.items.map((i) => i.id), [1, 2, 3]);
    });

    test('더 보기가 실패하면 받은 카드는 두고 까닭을 남긴다(다시 누를 수 있음)', () async {
      final api = PagedNowApi({null: page([1], 1), 1: page([2], null)})..failMore = true;
      final c = NowController(api: api);
      await c.load();
      await c.loadMore();
      expect(c.items.map((i) => i.id), [1]);
      expect(c.moreError, isNotNull);
      expect(c.hasMore, isTrue);
    });

    test('서버에 닿지 못하면 처음 카드 6장과 까닭, 더 보기는 없음', () async {
      final c = NowController(api: VesselFakeApi(fail: true));
      await c.load();
      expect(c.fromServer, isFalse);
      expect(c.error, isNotNull);
      expect(c.items.length, 6);
      expect(c.hasMore, isFalse);
    });
  });

  testWidgets('트윈쉽스 지금 탭: 서버 카드(관리자가 더한 것 포함)를 해마다 묶고, 더 보기로 이어 받는다', (tester) async {
    tester.view.physicalSize = const Size(400, 2400);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    final api = PagedNowApi({
      null: CursorPage(items: [NowItem.fromJson(nowJson(1, year: '2025')), NowItem.fromJson(nowJson(7))], nextCursor: 7),
      7: CursorPage(items: [NowItem.fromJson(nowJson(8, year: '2027'))], nextCursor: null),
    });
    final vault = MemoryKeyVault();
    await vault.write(makeConsent(DateTime(2026, 12, 7)));
    await tester.pumpWidget(VesselApp(api: api, sampleLoader: fakeSample, consentVault: vault));
    await tester.pumpAndSettle();
    await tester.tap(find.text('트윈쉽스 지금'));
    await tester.pumpAndSettle();
    expect(find.text('카드 7'), findsOneWidget);
    expect(find.text('특수목적 선박으로 확장'), findsNothing); // 서버 카드를 받으면 처음 카드는 안 보임
    await tester.scrollUntilVisible(find.text('더 보기'), 300);
    await tester.tap(find.text('더 보기'));
    await tester.pumpAndSettle();
    expect(find.text('2027'), findsOneWidget); // 이름표 없는 새 해도 보임
    expect(find.text('카드 8'), findsOneWidget);
    expect(find.text('더 보기'), findsNothing); // 끝
    expect(api.cursors, [null, 7]);
  });

  testWidgets('서버가 꺼져 있으면 처음 카드와 그 사실을 보여 준다', (tester) async {
    tester.view.physicalSize = const Size(400, 2400);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    final vault = MemoryKeyVault();
    await vault.write(makeConsent(DateTime(2026, 12, 7)));
    await tester.pumpWidget(VesselApp(api: VesselFakeApi(fail: true), sampleLoader: fakeSample, consentVault: vault));
    await tester.pumpAndSettle();
    await tester.tap(find.text('트윈쉽스 지금'));
    await tester.pumpAndSettle();
    expect(find.text('특수목적 선박으로 확장'), findsOneWidget);
    await tester.scrollUntilVisible(find.textContaining('처음 카드를 보여 주는 중'), 300);
  });

  test('제목의 연도 범위는 카드에서 뽑는다', () {
    expect(yearRange(['2026', '2025', '2026']), '2025 → 2026');
    expect(yearRange(['2025', '2027']), '2025 → 2027');
    expect(yearRange(['2027']), '2027');
    expect(yearRange([]), '지금');
  });
}
