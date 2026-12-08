import 'package:flutter/material.dart';

import '../brand.dart';
import '../controllers/now_controller.dart';
import '../controllers/vessel_data_controller.dart';
import '../theme.dart';
import '../widgets/chat_sheet.dart';
import 'twinships_now_screen.dart';
import 'yacht_screen.dart';
import 'vessel_home_screen.dart';

/// 내 서비스의 탭 틀: 쇼룸 · 트윈쉽스 지금 · 전기 관광선 (웹의 NAV_ITEMS 와 같은 세 칸) + 오른쪽 아래 동그라미 챗봇(ChatFab).
/// 좁은 화면은 하단 탭, 넓은 화면(웹)은 왼쪽 메뉴. (강사 샘플 HomeShell 과 같은 방식)
class VesselShell extends StatefulWidget {
  const VesselShell({super.key, required this.data, required this.now});
  final VesselDataController data;
  final NowController now; // 트윈쉽스 지금 카드 (서버 GET /now)

  @override
  State<VesselShell> createState() => _VesselShellState();
}

class _VesselShellState extends State<VesselShell> {
  int _tab = 0;

  static const _tabs = [
    (icon: Icons.directions_boat_outlined, selected: Icons.directions_boat, label: VesselBrand.tabShowroom),
    (icon: Icons.article_outlined, selected: Icons.article, label: VesselBrand.tabNow),
    (icon: Icons.directions_ferry_outlined, selected: Icons.directions_ferry, label: VesselBrand.tabYacht),
  ];

  @override
  Widget build(BuildContext context) {
    // IndexedStack: 탭을 바꿔도 각 화면의 스크롤 위치를 유지합니다.
    final body = IndexedStack(
      index: _tab,
      children: [
        VesselHomeScreen(data: widget.data),
        TwinshipsNowScreen(now: widget.now),
        const YachtScreen(),
      ],
    );
    void go(int i) => setState(() => _tab = i);

    if (MediaQuery.sizeOf(context).width >= 768) {
      return Scaffold(
        floatingActionButton: const ChatFab(),
        body: Row(
          children: [
            NavigationRail(
              selectedIndex: _tab,
              onDestinationSelected: go,
              labelType: NavigationRailLabelType.all,
              leading: const Padding(
                padding: EdgeInsets.symmetric(vertical: 16),
                child: SizedBox(
                  width: 88,
                  child: Text(
                    VesselBrand.name,
                    textAlign: TextAlign.center,
                    style: TextStyle(fontSize: 12, fontWeight: FontWeight.w800, color: AppColors.primary),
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
      floatingActionButton: const ChatFab(),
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
