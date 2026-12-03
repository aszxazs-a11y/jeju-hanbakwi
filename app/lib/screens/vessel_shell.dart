import 'package:flutter/material.dart';

import '../brand.dart';
import '../controllers/chat_controller.dart';
import '../controllers/vessel_data_controller.dart';
import '../theme.dart';
import 'lab_screen.dart';
import 'twinships_now_screen.dart';
import 'vessel_home_screen.dart';

/// 내 서비스의 탭 틀: 쇼룸 · 트윈쉽스 지금 · 점검 LAB (웹의 NAV_ITEMS 와 같은 세 칸).
/// 좁은 화면은 하단 탭, 넓은 화면(웹)은 왼쪽 메뉴. (강사 샘플 HomeShell 과 같은 방식)
class VesselShell extends StatefulWidget {
  const VesselShell({super.key, required this.data});
  final VesselDataController data;

  @override
  State<VesselShell> createState() => _VesselShellState();
}

class _VesselShellState extends State<VesselShell> {
  int _tab = 0;
  // 챗봇 대화는 탭을 바꿔도 남도록 틀이 들고 있습니다.
  late final _chat = ChatController(api: widget.data.api);

  @override
  void dispose() {
    _chat.dispose();
    super.dispose();
  }

  static const _tabs = [
    (icon: Icons.directions_boat_outlined, selected: Icons.directions_boat, label: VesselBrand.tabShowroom),
    (icon: Icons.article_outlined, selected: Icons.article, label: VesselBrand.tabNow),
    (icon: Icons.forum_outlined, selected: Icons.forum, label: VesselBrand.tabLab),
  ];

  @override
  Widget build(BuildContext context) {
    // IndexedStack: 탭을 바꿔도 각 화면의 스크롤 위치를 유지합니다.
    final body = IndexedStack(
      index: _tab,
      children: [
        VesselHomeScreen(data: widget.data),
        const TwinshipsNowScreen(),
        LabScreen(chat: _chat, data: widget.data),
      ],
    );
    void go(int i) => setState(() => _tab = i);

    if (MediaQuery.sizeOf(context).width >= 768) {
      return Scaffold(
        body: Row(
          children: [
            NavigationRail(
              selectedIndex: _tab,
              onDestinationSelected: go,
              labelType: NavigationRailLabelType.all,
              backgroundColor: AppColors.surface,
              leading: const Padding(
                padding: EdgeInsets.symmetric(vertical: 16),
                child: SizedBox(
                  width: 88,
                  child: Text(
                    VesselBrand.name,
                    textAlign: TextAlign.center,
                    style: TextStyle(fontSize: 12, fontWeight: FontWeight.w800, color: AppColors.secondary),
                  ),
                ),
              ),
              destinations: [
                for (final t in _tabs)
                  NavigationRailDestination(icon: Icon(t.icon), selectedIcon: Icon(t.selected), label: Text(t.label)),
              ],
            ),
            const VerticalDivider(width: 1, color: AppColors.line),
            Expanded(child: body),
          ],
        ),
      );
    }
    return Scaffold(
      body: body,
      bottomNavigationBar: NavigationBar(
        selectedIndex: _tab,
        onDestinationSelected: go,
        destinations: [
          for (final t in _tabs) NavigationDestination(icon: Icon(t.icon), selectedIcon: Icon(t.selected), label: t.label),
        ],
      ),
    );
  }
}
