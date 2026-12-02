import 'package:flutter/material.dart';

import '../brand.dart';
import '../controllers/scene_data_controller.dart';
import '../models/vessel.dart';
import '../theme.dart';
import '../vessels.dart';
import '../widgets/state_views.dart';
import '../widgets/vessel_widgets.dart';
import 'scene_detail_screen.dart';

/// 홈: 인사 + 마을 검색 → 해녀 숫자(공공데이터) → 특수선 카드 → 바다 장면 미리보기. (웹 app/page.tsx 와 같은 순서)
class VesselHomeScreen extends StatefulWidget {
  const VesselHomeScreen({super.key, required this.data, required this.onOpenScenes});
  final SceneDataController data;

  /// 장면 탭으로 넘어가기. 검색어(q)나 배 이름표(vessel)를 함께 넘깁니다.
  final void Function({String? q, String? vessel}) onOpenScenes;

  @override
  State<VesselHomeScreen> createState() => _VesselHomeScreenState();
}

class _VesselHomeScreenState extends State<VesselHomeScreen> {
  final _search = TextEditingController();

  @override
  void dispose() {
    _search.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final data = widget.data;
    return SafeArea(
      child: ListenableBuilder(
        listenable: data,
        builder: (context, _) {
          return ListView(
            padding: const EdgeInsets.fromLTRB(16, 16, 16, 32),
            children: [
              CenteredBody(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(
                      VesselBrand.subtitle,
                      style: TextStyle(fontSize: 12, letterSpacing: 2, color: AppColors.secondary, fontWeight: FontWeight.w700),
                    ),
                    const SizedBox(height: 8),
                    Text.rich(
                      TextSpan(
                        children: [
                          TextSpan(text: '${VesselBrand.headline[0]}\n'),
                          TextSpan(text: VesselBrand.headline[1], style: const TextStyle(color: AppColors.secondary)),
                        ],
                      ),
                      style: const TextStyle(fontSize: 28, fontWeight: FontWeight.w800, height: 1.25),
                    ),
                    const SizedBox(height: 12),
                    const Text(VesselBrand.intro, style: TextStyle(color: AppColors.muted, height: 1.5)),
                    const SizedBox(height: 6),
                    const Text('만든 사람: ${VesselBrand.author}', style: TextStyle(fontSize: 13, color: AppColors.muted)),
                    const SizedBox(height: 16),
                    SearchPill(
                      controller: _search,
                      hint: VesselBrand.searchHint,
                      onSubmitted: (q) => widget.onOpenScenes(q: q),
                    ),
                    const SizedBox(height: 24),
                    const _HaenyeoNumbers(),
                    const SizedBox(height: 28),
                    if (data.loading)
                      const Padding(padding: EdgeInsets.all(32), child: LoadingView())
                    else
                      ..._content(context, data),
                    const SizedBox(height: 24),
                    const LearningNote(),
                  ],
                ),
              ),
            ],
          );
        },
      ),
    );
  }

  List<Widget> _content(BuildContext context, SceneDataController data) {
    final counts = countScenesByVessel(data.scenes);
    final preview = previewScenes(data.scenes, data.vessels);
    final wide = MediaQuery.sizeOf(context).width >= 768;
    return [
      const Text('트윈쉽스가 설계하는 제주 특수선', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700)),
      const SizedBox(height: 12),
      // 폰은 한 줄에 한 장, 넓은 화면은 두 장씩
      _Grid(
        columns: wide ? 2 : 1,
        children: [
          for (final v in data.vessels)
            VesselCard(vessel: v, sceneCount: counts[v.id] ?? 0, onTap: () => widget.onOpenScenes(vessel: v.slug)),
        ],
      ),
      const SizedBox(height: 28),
      Row(
        children: [
          const Expanded(child: Text('마을 앞바다 장면', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700))),
          TextButton(onPressed: () => widget.onOpenScenes(q: '', vessel: ''), child: Text('전체 ${data.scenes.length}곳 보기')),
        ],
      ),
      const SizedBox(height: 8),
      // 옆으로 넘겨 보는 미리보기 (웹의 가로 스크롤 줄)
      SizedBox(
        height: 300,
        child: ListView.separated(
          scrollDirection: Axis.horizontal,
          itemCount: preview.length,
          separatorBuilder: (_, _) => const SizedBox(width: 12),
          itemBuilder: (context, i) {
            final scene = preview[i];
            return SizedBox(
              width: 256,
              child: SceneCard(
                scene: scene,
                vessel: findVessel(data.vessels, scene.vesselId),
                onTap: () => openSceneDetail(context, scene, data),
              ),
            );
          },
        ),
      ),
      const SizedBox(height: 8),
      DataSourceNote(fromServer: data.fromServer, error: data.error),
    ];
  }
}

/// 공공데이터에서 바로 뽑은 숫자 (data/public/README.md). 웹 홈과 같은 숫자 · 출처입니다.
class _HaenyeoNumbers extends StatelessWidget {
  const _HaenyeoNumbers();

  @override
  Widget build(BuildContext context) {
    const big = TextStyle(fontSize: 28, fontWeight: FontWeight.w800);
    const unit = TextStyle(fontSize: 15, fontWeight: FontWeight.w600, color: AppColors.muted);
    const small = TextStyle(fontSize: 13, color: AppColors.muted);
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text('공공데이터로 본 제주 바다', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: AppColors.secondary)),
            const SizedBox(height: 8),
            Wrap(
              spacing: 32,
              runSpacing: 12,
              children: [
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text.rich(
                      TextSpan(
                        children: [
                          const TextSpan(text: '4,011'),
                          const TextSpan(text: '명', style: unit),
                          TextSpan(text: '  →  ', style: unit.copyWith(fontSize: 20)),
                          const TextSpan(text: '2,371'),
                          const TextSpan(text: '명', style: unit),
                        ],
                      ),
                      style: big,
                    ),
                    const Text('제주 해녀 수, 2016 → 2025 (10년 새 41% 감소)', style: small),
                  ],
                ),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('63%', style: big.copyWith(color: AppColors.primary)),
                    const Text('2025년 해녀 중 70세 이상', style: small),
                  ],
                ),
              ],
            ),
            const SizedBox(height: 12),
            const Text(
              '출처: 제주특별자치도_해녀인구현황 (공공데이터포털, 2025-12-31 기준)',
              style: TextStyle(fontSize: 12, color: AppColors.muted),
            ),
          ],
        ),
      ),
    );
  }
}

/// 카드를 [columns] 칸씩 늘어놓는 단순한 격자. (카드 높이가 제각각이어도 잘리지 않게 Row 로 묶습니다)
class _Grid extends StatelessWidget {
  const _Grid({required this.columns, required this.children});
  final int columns;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    final rows = <Widget>[];
    for (var i = 0; i < children.length; i += columns) {
      final cells = [
        for (var c = 0; c < columns; c++)
          Expanded(child: i + c < children.length ? children[i + c] : const SizedBox()),
      ];
      rows.add(
        Padding(
          padding: const EdgeInsets.only(bottom: 12),
          child: IntrinsicHeight(
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [for (var c = 0; c < cells.length; c++) ...[if (c > 0) const SizedBox(width: 12), cells[c]]],
            ),
          ),
        ),
      );
    }
    return Column(children: rows);
  }
}

/// 장면 상세 화면을 엽니다. (홈 · 장면 목록에서 같이 씁니다)
void openSceneDetail(BuildContext context, Scene scene, SceneDataController data) {
  Navigator.of(context).push(MaterialPageRoute(builder: (_) => SceneDetailScreen(sceneId: scene.id, data: data)));
}
