import 'package:flutter/material.dart';

import 'api/api_client.dart';
import 'brand.dart';
import 'controllers/vessel_data_controller.dart';
import 'screens/vessel_shell.dart';
import 'theme.dart';

/// 내 서비스 앱의 뿌리. (강사 샘플의 뿌리 JejuApp 은 app.dart 에 그대로 두었습니다)
/// api 와 임시 데이터 읽기를 밖에서 받으므로 테스트에서 가짜를 넣을 수 있습니다.
class VesselApp extends StatefulWidget {
  const VesselApp({super.key, required this.api, this.sampleLoader});
  final ApiClient api;
  final SampleLoader? sampleLoader;

  @override
  State<VesselApp> createState() => _VesselAppState();
}

class _VesselAppState extends State<VesselApp> {
  late final _data = VesselDataController(api: widget.api, sampleLoader: widget.sampleLoader)..load();

  @override
  void dispose() {
    _data.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: VesselBrand.name,
      debugShowCheckedModeBanner: false,
      theme: buildTheme(),
      home: VesselShell(data: _data),
    );
  }
}
