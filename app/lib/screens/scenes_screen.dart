import 'package:flutter/material.dart';

import '../brand.dart';
import '../controllers/scene_data_controller.dart';
import '../controllers/scene_filter_controller.dart';
import '../models/vessel.dart';
import '../theme.dart';
import '../vessels.dart';
import '../widgets/state_views.dart';
import '../widgets/vessel_widgets.dart';
import 'vessel_home_screen.dart' show openSceneDetail;

/// 바다 장면 목록: 검색어 + 배 종류 칩으로 거릅니다. (웹 app/scenes/page.tsx 와 같은 화면)
/// 서버에서 받은 20곳을 vessels.dart 의 순수 함수로 거르고, 서버에 닿지 못하면 임시 데이터.
class ScenesScreen extends StatefulWidget {
  const ScenesScreen({super.key, required this.data, required this.filter});
  final SceneDataController data;
  final SceneFilterController filter;

  @override
  State<ScenesScreen> createState() => _ScenesScreenState();
}

class _ScenesScreenState extends State<ScenesScreen> {
  late final _search = TextEditingController(text: widget.filter.q);

  @override
  void initState() {
    super.initState();
    // 홈에서 검색어를 바꿔 넘어오면 검색창 글자도 맞춥니다.
    widget.filter.addListener(_syncSearch);
  }

  void _syncSearch() {
    if (_search.text != widget.filter.q) _search.text = widget.filter.q;
  }

  @override
  void dispose() {
    widget.filter.removeListener(_syncSearch);
    _search.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final data = widget.data;
    final filter = widget.filter;
    return SafeArea(
      child: ListenableBuilder(
        listenable: Listenable.merge([data, filter]),
        builder: (context, _) {
          final scenes = filterScenes(data.scenes, data.vessels, q: filter.q, vessel: filter.vessel);
          final selected = findVesselBySlug(data.vessels, filter.vessel);
          final wide = MediaQuery.sizeOf(context).width >= 768;
          return CustomScrollView(
            slivers: [
              SliverPadding(
                padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
                sliver: SliverToBoxAdapter(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text('바다 장면', style: TextStyle(fontSize: 24, fontWeight: FontWeight.w800)),
                      const SizedBox(height: 16),
                      SearchPill(
                        controller: _search,
                        hint: VesselBrand.searchHint,
                        onSubmitted: (q) => filter.set(q: q),
                      ),
                      const SizedBox(height: 12),
                      // 배 종류 칩. 옆으로 밀어서 봅니다.
                      SingleChildScrollView(
                        scrollDirection: Axis.horizontal,
                        child: Row(
                          children: [
                            ChoiceChip(
                              label: const Text('전체'),
                              selected: filter.vessel.isEmpty,
                              onSelected: (_) => filter.set(vessel: ''),
                            ),
                            for (final v in data.vessels) ...[
                              const SizedBox(width: 8),
                              ChoiceChip(
                                label: Text(v.name),
                                selected: filter.vessel == v.slug,
                                onSelected: (_) => filter.toggleVessel(v.slug),
                              ),
                            ],
                          ],
                        ),
                      ),
                      if (selected != null) ...[
                        const SizedBox(height: 12),
                        Container(
                          width: double.infinity,
                          padding: const EdgeInsets.all(16),
                          decoration: BoxDecoration(
                            color: AppColors.surface,
                            borderRadius: BorderRadius.circular(AppRadius.card),
                          ),
                          child: Text(selected.why, style: const TextStyle(fontSize: 14, color: AppColors.muted, height: 1.5)),
                        ),
                      ],
                      const SizedBox(height: 16),
                    ],
                  ),
                ),
              ),
              if (data.loading)
                const SliverFillRemaining(hasScrollBody: false, child: LoadingView())
              else if (scenes.isEmpty)
                const SliverFillRemaining(
                  hasScrollBody: false,
                  child: EmptyView(message: '조건에 맞는 장면이 없어요.\n마을 이름이나 배 종류를 바꿔 보세요.'),
                )
              else ...[
                SliverPadding(
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  sliver: SliverToBoxAdapter(
                    child: Text('총 ${scenes.length}곳', style: const TextStyle(fontSize: 14, color: AppColors.muted)),
                  ),
                ),
                SliverPadding(
                  padding: const EdgeInsets.all(16),
                  // 폰은 한 줄에 한 장(카드 높이는 내용만큼), 넓은 화면은 여러 장씩 격자
                  sliver: wide
                      ? SliverGrid.builder(
                          gridDelegate: const SliverGridDelegateWithMaxCrossAxisExtent(
                            maxCrossAxisExtent: 360,
                            mainAxisSpacing: 12,
                            crossAxisSpacing: 12,
                            mainAxisExtent: 340,
                          ),
                          itemCount: scenes.length,
                          itemBuilder: (context, i) => _card(context, scenes[i]),
                        )
                      : SliverList.separated(
                          itemCount: scenes.length,
                          separatorBuilder: (_, _) => const SizedBox(height: 12),
                          itemBuilder: (context, i) => _card(context, scenes[i]),
                        ),
                ),
              ],
              if (!data.loading)
                SliverPadding(
                  padding: const EdgeInsets.fromLTRB(16, 0, 16, 32),
                  sliver: SliverToBoxAdapter(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        DataSourceNote(fromServer: data.fromServer, error: data.error),
                        const SizedBox(height: 8),
                        const LearningNote(),
                      ],
                    ),
                  ),
                ),
            ],
          );
        },
      ),
    );
  }

  Widget _card(BuildContext context, Scene scene) => SceneCard(
    scene: scene,
    vessel: findVessel(widget.data.vessels, scene.vesselId),
    onTap: () => openSceneDetail(context, scene, widget.data),
  );
}
