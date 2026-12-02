import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart' show rootBundle;

import '../api/api_client.dart';
import '../models/vessel.dart';
import 'safe_notifier.dart';

/// 임시 데이터를 꺼내는 함수. 테스트에서는 가짜를 넣습니다.
typedef SampleLoader = Future<VesselData> Function();

/// 특수선 목록을 서버(GET /vessels)에서 받아 옵니다. (웹의 useVessels 와 같은 일)
/// 서버에 닿지 못하면 화면이 죽지 않도록 앱에 넣어 둔 임시 데이터로 대신 보여 주고, 그 사실을 [error] 로 알립니다.
class VesselDataController extends ChangeNotifier with SafeNotifier {
  VesselDataController({required this.api, SampleLoader? sampleLoader})
    : _sampleLoader = sampleLoader ?? loadBundledSample;

  final ApiClient api;
  final SampleLoader _sampleLoader;

  bool loading = true;
  List<Vessel> vessels = [];
  bool fromServer = false; // false 면 임시 데이터
  String? error; // 서버에 닿지 못한 까닭 (임시 데이터를 보여 줄 때)

  Future<void> load() async {
    loading = true;
    notifyListeners();
    VesselData data;
    String? failed;
    try {
      data = VesselData(vessels: await api.getVessels(), fromServer: true);
    } on ApiException catch (e) {
      failed = e.message;
      data = await _sampleLoader();
    }
    if (isDisposed) return;
    vessels = data.vessels;
    fromServer = data.fromServer;
    error = failed;
    loading = false;
    notifyListeners();
  }
}

/// 앱에 넣어 둔 임시 데이터(assets/data/sample-vessels.json, 웹과 같은 내용)를 읽습니다.
Future<VesselData> loadBundledSample() async {
  final vessels = jsonDecode(await rootBundle.loadString('assets/data/sample-vessels.json')) as List;
  return VesselData(
    vessels: vessels.map((e) => Vessel.fromJson(e as Map<String, dynamic>)).toList(),
    fromServer: false,
  );
}
