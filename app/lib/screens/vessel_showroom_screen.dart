import 'package:flutter/foundation.dart';
import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:webview_flutter/webview_flutter.dart';

import '../links.dart';
import '../theme.dart';
import '../widgets/state_views.dart';

/// 배 한 척의 3D 쇼룸 · 내부 구조 · 도면 7장을 웹(`/embed/ship`)에서 그대로 띄우는 화면.
///
/// 3D(three.js)와 도면은 앱에서 다시 만들지 않습니다. 웹을 고치면 앱에도 바로 반영되게 하려는 것.
/// 그래서 웹(Next.js)이 켜져 있어야 보이고, 닿지 못하면 "다시 시도" 안내를 띄웁니다.
class VesselShowroomScreen extends StatefulWidget {
  const VesselShowroomScreen({super.key, required this.title, required this.url});

  final String title;
  final String url;

  @override
  State<VesselShowroomScreen> createState() => _VesselShowroomScreenState();
}

class _VesselShowroomScreenState extends State<VesselShowroomScreen> {
  late final WebViewController _controller;
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _controller = WebViewController();
    // 크롬(Flutter 웹)에서는 iframe 으로 떠서 아래 설정을 쓸 수 없습니다(부르면 오류). 로딩 · 오류 표시도 폰에서만.
    if (kIsWeb) {
      _loading = false;
    } else {
      _controller
        ..setJavaScriptMode(JavaScriptMode.unrestricted)
        ..setBackgroundColor(AppColors.night)
        ..setNavigationDelegate(
          NavigationDelegate(
            // 웹뷰 안에서는 우리 웹 화면만. 다른 사이트 링크(트윈쉽스 홈페이지 등)는 바깥 브라우저로 넘깁니다.
            // (웹뷰에는 주소창이 없어, 안에서 다른 사이트로 넘어가면 어디에 있는지 알 수 없음)
            onNavigationRequest: (request) {
              final target = Uri.tryParse(request.url);
              if (target != null && isSameSite(Uri.parse(widget.url), target)) return NavigationDecision.navigate;
              final outside = safeLink(request.url);
              if (outside != null) launchUrl(outside, mode: LaunchMode.externalApplication);
              return NavigationDecision.prevent;
            },
            onPageFinished: (_) {
              if (mounted) setState(() => _loading = false);
            },
            onWebResourceError: (e) {
              // 그림 한 장 같은 작은 실패는 무시하고, 페이지 자체를 못 불러왔을 때만 안내
              if (e.isForMainFrame == false || !mounted) return;
              setState(() {
                _loading = false;
                _error = '웹 쇼룸에 닿지 못했어요.\n웹이 켜져 있는지 확인해 주세요.';
              });
            },
          ),
        );
    }
    _controller.loadRequest(Uri.parse(widget.url));
  }

  void _retry() {
    setState(() {
      _loading = true;
      _error = null;
    });
    _controller.loadRequest(Uri.parse(widget.url));
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(widget.title)),
      body: _error != null
          ? ErrorView(message: _error!, onRetry: _retry)
          : Stack(
              children: [
                WebViewWidget(
                  controller: _controller,
                  // 손가락 움직임을 배 돌리기(3D)가 먼저 받게 합니다.
                  gestureRecognizers: {Factory<OneSequenceGestureRecognizer>(() => EagerGestureRecognizer())},
                ),
                if (_loading) const LoadingView(message: '3D 쇼룸을 불러오는 중이에요...'),
              ],
            ),
    );
  }
}
