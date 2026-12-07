import 'package:flutter/material.dart';

import 'api/api_client.dart';
import 'auth/ai_key_store.dart' show KeyVault;
import 'brand.dart';
import 'controllers/chat_controller.dart';
import 'controllers/consent_controller.dart';
import 'controllers/now_controller.dart';
import 'controllers/vessel_data_controller.dart';
import 'screens/vessel_shell.dart';
import 'theme.dart';
import 'widgets/chat_sheet.dart';

/// 내 서비스 앱의 뿌리. (강사 샘플의 뿌리 JejuApp 은 app.dart 에 그대로 두었습니다)
/// api 와 임시 데이터 읽기를 밖에서 받으므로 테스트에서 가짜를 넣을 수 있습니다.
class VesselApp extends StatefulWidget {
  const VesselApp({super.key, required this.api, this.sampleLoader, this.consentVault});
  final ApiClient api;
  final SampleLoader? sampleLoader;

  /// 챗봇 개인정보 동의를 남길 곳. 비우면 기기 보안 저장소(테스트는 MemoryKeyVault)
  final KeyVault? consentVault;

  @override
  State<VesselApp> createState() => _VesselAppState();
}

class _VesselAppState extends State<VesselApp> {
  late final _data = VesselDataController(api: widget.api, sampleLoader: widget.sampleLoader)..load();
  late final _now = NowController(api: widget.api)..load(); // 트윈쉽스 지금 카드
  // 오른쪽 아래 챗봇 대화: 어느 화면(쇼룸 · 배 상세)에서 열어도 같은 대화가 이어지도록 여기서 하나만
  late final _chat = ChatController(api: widget.api);
  late final _consent = ConsentController(vault: widget.consentVault ?? SecureConsentVault())..load();

  @override
  void dispose() {
    _chat.dispose();
    _consent.dispose();
    _data.dispose();
    _now.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: VesselBrand.name,
      debugShowCheckedModeBanner: false,
      theme: buildTheme(),
      // 모든 화면 위에 대화 통로를 깔아 둡니다(ChatFab 이 찾아 씀)
      builder: (context, child) => ChatScope(chat: _chat, consent: _consent, data: _data, child: child!),
      home: VesselShell(data: _data, now: _now),
    );
  }
}
