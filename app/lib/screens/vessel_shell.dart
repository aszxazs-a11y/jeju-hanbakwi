import 'package:flutter/material.dart';

import '../brand.dart';
import '../controllers/scene_data_controller.dart';
import '../controllers/scene_filter_controller.dart';
import '../theme.dart';
import 'scenes_screen.dart';
import 'vessel_home_screen.dart';

/// 내 서비스의 탭 틀: 홈 · 바다 장면 (웹의 NAV_ITEMS 와 같은 두 칸).
/// 좁은 화면은 하단 탭, 넓은 화면(웹)은 왼쪽 메뉴. (강사 샘플 HomeShell 과 같은 방식)
class VesselShell extends StatefulWidget {
  const VesselShell({super.key, required this.data, required this.filter});
  final SceneDataController data;
  final SceneFilterController filter;

  @override
  State<VesselShell> createState() => _VesselShellState();
}

class _VesselShellState extends State<VesselShell> {
  int _tab = 0;

  static const _tabs = [
    (icon: Icons.home_outlined, selected: Icons.home, label: '홈'),
    (icon: Icons.directions_boat_outlined, selected: Icons.directions_boat, label: '바다 장면'),
  ];

  /// 홈에서 검색하거나 배를 고르면 그 조건으로 장면 탭을 엽니다.
  void _openScenes({String? q, String? vessel}) {
    widget.filter.set(q: q ?? '', vessel: vessel ?? '');
    setState(() => _tab = 1);
  }

  @override
  Widget build(BuildContext context) {
    // IndexedStack: 탭을 바꿔도 각 화면이 스크롤 위치 · 입력 중인 글을 유지합니다.
    final body = IndexedStack(
      index: _tab,
      children: [
        VesselHomeScreen(data: widget.data, onOpenScenes: _openScenes),
        ScenesScreen(data: widget.data, filter: widget.filter),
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
