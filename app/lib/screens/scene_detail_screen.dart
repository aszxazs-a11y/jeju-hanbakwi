import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import '../controllers/scene_data_controller.dart';
import '../theme.dart';
import '../vessels.dart';
import '../widgets/state_views.dart';
import '../widgets/vessel_widgets.dart';

/// 장면 상세: 배 그림 → 마을 · 지역 → 제목 → 한 줄 → 이 배는(하는 일 · 왜 필요한가 · 가정 치수) → 위치 · 출처.
/// (웹 app/scenes/[id]/page.tsx 와 같은 순서)
class SceneDetailScreen extends StatelessWidget {
  const SceneDetailScreen({super.key, required this.sceneId, required this.data});
  final int sceneId;
  final SceneDataController data;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(),
      body: ListenableBuilder(
        listenable: data,
        builder: (context, _) {
          if (data.loading) return const LoadingView();
          final matches = data.scenes.where((s) => s.id == sceneId);
          final scene = matches.isEmpty ? null : matches.first;
          final vessel = scene == null ? null : findVessel(data.vessels, scene.vesselId);
          if (scene == null || vessel == null) {
            return const EmptyView(message: '이 장면을 찾을 수 없어요.\n없는 장면이거나 목록이 바뀌었을 수 있어요.');
          }
          final size = formatAssumedSize(vessel);
          return ListView(
            padding: const EdgeInsets.fromLTRB(16, 0, 16, 32),
            children: [
              CenteredBody(
                maxWidth: 760,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    ClipRRect(
                      borderRadius: BorderRadius.circular(AppRadius.card),
                      child: VesselImage(imageUrl: scene.imageUrl),
                    ),
                    if (scene.imageCredit != null) ...[
                      const SizedBox(height: 6),
                      Text('그림: ${scene.imageCredit}', style: const TextStyle(fontSize: 12, color: AppColors.muted)),
                    ],
                    const SizedBox(height: 20),
                    Text('${scene.portName} · ${scene.area}', style: const TextStyle(fontSize: 14, color: AppColors.muted)),
                    const SizedBox(height: 6),
                    Text(scene.title, style: const TextStyle(fontSize: 26, fontWeight: FontWeight.w800)),
                    const SizedBox(height: 6),
                    Text(scene.oneLiner, style: const TextStyle(fontSize: 17, color: AppColors.muted)),
                    const SizedBox(height: 20),
                    Card(
                      child: Padding(
                        padding: const EdgeInsets.all(20),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(vessel.name, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700)),
                            const SizedBox(height: 8),
                            Text(vessel.role, style: const TextStyle(height: 1.5)),
                            const SizedBox(height: 12),
                            Container(
                              width: double.infinity,
                              padding: const EdgeInsets.all(12),
                              decoration: BoxDecoration(
                                color: AppColors.sand,
                                borderRadius: BorderRadius.circular(AppRadius.card),
                              ),
                              child: Text.rich(
                                TextSpan(
                                  children: [
                                    const TextSpan(
                                      text: '왜 필요한가 · ',
                                      style: TextStyle(fontWeight: FontWeight.w700, color: AppColors.secondary),
                                    ),
                                    TextSpan(text: vessel.why),
                                  ],
                                ),
                                style: const TextStyle(fontSize: 14, height: 1.5),
                              ),
                            ),
                            if (size.isNotEmpty) ...[
                              const SizedBox(height: 10),
                              Text('개념 치수: $size', style: const TextStyle(fontSize: 14, color: AppColors.muted)),
                            ],
                            const SizedBox(height: 12),
                            Wrap(
                              spacing: 8,
                              runSpacing: 8,
                              children: [
                                // 도면 보기는 웹의 3D 쇼룸 · 도면을 앱에 옮길 때 연결합니다.
                                const OutlinedButton(onPressed: null, child: Text('도면 보기 (준비 중)')),
                                if (vessel.sourceUrl != null)
                                  OutlinedButton.icon(
                                    onPressed: () => launchUrl(Uri.parse(vessel.sourceUrl!), mode: LaunchMode.externalApplication),
                                    icon: const Icon(Icons.open_in_new, size: 16),
                                    label: const Text('트윈쉽스 홈페이지'),
                                  ),
                              ],
                            ),
                          ],
                        ),
                      ),
                    ),
                    const SizedBox(height: 20),
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Icon(Icons.place_outlined, size: 18, color: AppColors.muted),
                        const SizedBox(width: 6),
                        Expanded(
                          child: Text(
                            '${scene.address} 앞바다 · 배 위치 ${formatLatLng(scene.lat, scene.lng)} '
                            '(포구에서 바다 쪽으로 띄운 가상 위치, 실제 어장 좌표 아님)',
                            style: const TextStyle(fontSize: 14, color: AppColors.muted),
                          ),
                        ),
                      ],
                    ),
                    if (scene.dataSource.isNotEmpty) ...[
                      const SizedBox(height: 8),
                      Text('데이터: ${scene.dataSource}', style: const TextStyle(fontSize: 14, color: AppColors.muted)),
                    ],
                    const SizedBox(height: 12),
                    DataSourceNote(fromServer: data.fromServer, error: data.error),
                    const SizedBox(height: 8),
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
}
