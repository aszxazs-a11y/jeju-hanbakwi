import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import '../config.dart';
import '../controllers/vessel_data_controller.dart';
import '../links.dart';
import '../theme.dart';
import '../vessels.dart';
import '../widgets/chat_sheet.dart';
import '../widgets/state_views.dart';
import '../widgets/vessel_widgets.dart';
import 'vessel_showroom_screen.dart';

/// 배 상세: 그림 → 이름 · 하는 일 → 왜 필요한가 → 개념 치수 → 도면 · 트윈쉽스 홈페이지.
/// (웹 쇼룸에서 배를 골랐을 때 오른쪽에 뜨는 설명판 ShowroomPanel 과 같은 내용. 3D · 도면은 웹 화면을 웹뷰로 띄움: VesselShowroomScreen)
class VesselDetailScreen extends StatelessWidget {
  const VesselDetailScreen({super.key, required this.slug, required this.data});
  final String slug;
  final VesselDataController data;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(),
      // 여기서 연 챗봇은 이 배를 "이 배" 로 알아듣습니다
      floatingActionButton: ChatFab(vesselSlug: slug),
      body: ListenableBuilder(
        listenable: data,
        builder: (context, _) {
          if (data.loading) return const LoadingView();
          final vessel = findVesselBySlug(data.vessels, slug);
          if (vessel == null) {
            return const EmptyView(message: '이 배를 찾을 수 없어요.\n없는 배이거나 목록이 바뀌었을 수 있어요.');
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
                      child: VesselImage(imageUrl: vessel.imageUrl),
                    ),
                    if (vessel.imageCredit != null) ...[
                      const SizedBox(height: 6),
                      Text('그림: ${vessel.imageCredit}', style: const TextStyle(fontSize: 12, color: AppColors.muted)),
                    ],
                    const SizedBox(height: 20),
                    const Text(
                      'CONCEPT · 학습용',
                      style: TextStyle(fontSize: 12, letterSpacing: 1.5, fontWeight: FontWeight.w700, color: AppColors.secondary),
                    ),
                    const SizedBox(height: 6),
                    Text(vessel.name, style: const TextStyle(fontSize: 26, fontWeight: FontWeight.w800)),
                    const SizedBox(height: 8),
                    Text(vessel.role, style: const TextStyle(fontSize: 16, height: 1.5)),
                    const SizedBox(height: 16),
                    Container(
                      width: double.infinity,
                      padding: const EdgeInsets.all(14),
                      decoration: BoxDecoration(
                        color: AppColors.surface,
                        border: Border.all(color: AppColors.line),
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
                      const SizedBox(height: 12),
                      Text('개념 치수 · $size', style: const TextStyle(fontSize: 14, color: AppColors.muted)),
                    ],
                    const SizedBox(height: 16),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: [
                        // 3D · 내부 구조 · 도면 7장은 웹 쇼룸을 웹뷰로 띄웁니다(앱에서 다시 만들지 않음)
                        FilledButton.icon(
                          onPressed: () => Navigator.of(context).push(
                            MaterialPageRoute(
                              builder: (_) => VesselShowroomScreen(title: vessel.name, url: vesselShowroomUrl(Config.webUrl, vessel.slug)),
                            ),
                          ),
                          icon: const Icon(Icons.view_in_ar, size: 16),
                          label: const Text('3D · 도면 보기'),
                        ),
                        // 서버에서 온 주소는 https 일 때만 버튼을 보여 주고 엽니다(links.dart)
                        if (safeLink(vessel.sourceUrl) case final source?)
                          OutlinedButton.icon(
                            onPressed: () => launchUrl(source, mode: LaunchMode.externalApplication),
                            icon: const Icon(Icons.open_in_new, size: 16),
                            label: const Text('트윈쉽스 홈페이지'),
                          ),
                      ],
                    ),
                    const SizedBox(height: 20),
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

/// 배 상세 화면을 엽니다. (쇼룸 탭 · 트윈쉽스 지금 탭에서 같이 씁니다)
void openVesselDetail(BuildContext context, String slug, VesselDataController data) {
  Navigator.of(context).push(MaterialPageRoute(builder: (_) => VesselDetailScreen(slug: slug, data: data)));
}
