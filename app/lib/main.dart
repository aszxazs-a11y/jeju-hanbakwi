import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'api/api_client.dart';
import 'vessel_app.dart';

// 앱을 켜면 내 서비스(트윈쉽스 제주 선박 3D 쇼룸)가 뜹니다.
// 강사 샘플("제주 한 바퀴")은 app.dart 의 JejuApp 으로 남아 있고, 샘플 테스트(test/)가 그대로 확인합니다.
// 내 서비스에는 아직 로그인 · 찜이 없어서 Supabase 로그인 준비는 하지 않습니다.
Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  // 한글 글꼴을 먼저 다 불러온 뒤 화면을 그립니다.
  // 글꼴이 늦게 오면 첫 화면의 칩·버튼 너비가 잘못 계산되어 글자가 잘립니다(웹 실행에서 발생).
  await _loadFonts();

  runApp(VesselApp(api: ApiClient()));
}

Future<void> _loadFonts() async {
  final loader = FontLoader('Pretendard')
    ..addFont(rootBundle.load('assets/fonts/Pretendard-Regular.otf'))
    ..addFont(rootBundle.load('assets/fonts/Pretendard-Bold.otf'));
  await loader.load();
}
