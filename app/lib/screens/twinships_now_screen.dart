import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import '../config.dart';
import '../controllers/vessel_data_controller.dart';
import '../theme.dart';
import '../twinships.dart';
import '../widgets/state_views.dart';
import '../widgets/vessel_widgets.dart';
import 'vessel_detail_screen.dart';

/// 트윈쉽스 지금 탭: 2025 → 2026 사업 방향 카드. (웹 홈의 "02 · TWINSHIPS NOW" 섹션과 같은 내용)
/// 배와 이어진 카드는 앱의 배 상세로, 보기 방식(선 · 점 · 면) 카드는 3D 가 있는 웹 쇼룸으로 갑니다.
class TwinshipsNowScreen extends StatelessWidget {
  const TwinshipsNowScreen({super.key, required this.data});
  final VesselDataController data;

  void _run(BuildContext context, NowAction a) {
    final slug = a.vesselSlug;
    if (slug != null) {
      openVesselDetail(context, slug, data);
    } else {
      launchUrl(Uri.parse('${Config.webUrl}/#showroom'), mode: LaunchMode.externalApplication);
    }
  }

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      child: ListView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 32),
        children: [
          CenteredBody(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  '02 · TWINSHIPS NOW',
                  style: TextStyle(fontSize: 12, letterSpacing: 2, color: AppColors.secondary, fontWeight: FontWeight.w700),
                ),
                const SizedBox(height: 8),
                const Text.rich(
                  TextSpan(
                    children: [
                      TextSpan(text: '2025 → 2026,\n'),
                      TextSpan(text: '트윈쉽스가 가는 길.', style: TextStyle(color: AppColors.secondary)),
                    ],
                  ),
                  style: TextStyle(fontSize: 28, fontWeight: FontWeight.w800, height: 1.25),
                ),
                const SizedBox(height: 8),
                const Text(
                  '목표는 ${TwinshipsNow.mission}. 카드를 누르면 관련된 배나 웹 쇼룸의 보기 방식으로 이어서 볼 수 있어요.',
                  style: TextStyle(color: AppColors.muted, height: 1.5),
                ),
                for (final y in TwinshipsNow.years) ...[
                  const SizedBox(height: 28),
                  Container(
                    padding: const EdgeInsets.only(bottom: 8),
                    decoration: const BoxDecoration(border: Border(bottom: BorderSide(color: AppColors.ink, width: 2))),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.end,
                      children: [
                        Text(y.year, style: const TextStyle(fontSize: 36, fontWeight: FontWeight.w800, height: 1)),
                        const Spacer(),
                        Text(y.label, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: AppColors.muted)),
                      ],
                    ),
                  ),
                  const SizedBox(height: 12),
                  for (final item in y.items)
                    Padding(
                      padding: const EdgeInsets.only(bottom: 12),
                      child: _NowCard(item: item, onAction: (a) => _run(context, a)),
                    ),
                ],
                const SizedBox(height: 8),
                const Text(
                  '출처: 트윈쉽스 홈페이지 회사 소개 · 전략 섹션을 요약 (${TwinshipsNow.checkedAt} 확인)',
                  style: TextStyle(fontSize: 12, color: AppColors.muted),
                ),
                const SizedBox(height: 8),
                const LearningNote(),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

/// 사업 동향 카드. 이어 볼 곳이 있으면 카드 전체가 버튼(누를 곳을 크게).
class _NowCard extends StatelessWidget {
  const _NowCard({required this.item, required this.onAction});
  final NowItem item;
  final void Function(NowAction) onAction;

  @override
  Widget build(BuildContext context) {
    final action = item.action;
    return Card(
      child: InkWell(
        onTap: action == null ? null : () => onAction(action),
        child: Padding(
          padding: const EdgeInsets.all(18),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Tag(item.tag, color: AppColors.secondary, background: AppColors.secondarySoft),
              const SizedBox(height: 10),
              Text(item.title, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700)),
              const SizedBox(height: 6),
              Text(item.body, style: const TextStyle(fontSize: 14, height: 1.5, color: AppColors.muted)),
              if (action != null) ...[
                const SizedBox(height: 12),
                const Divider(height: 1, color: AppColors.line),
                const SizedBox(height: 10),
                Row(
                  children: [
                    Icon(action.isVessel ? Icons.directions_boat : Icons.open_in_new, size: 16, color: AppColors.secondary),
                    const SizedBox(width: 6),
                    Expanded(
                      child: Text(
                        action.isVessel ? action.label : '웹 쇼룸에서 ${action.label}',
                        style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: AppColors.secondary),
                      ),
                    ),
                    const Icon(Icons.arrow_forward, size: 16, color: AppColors.secondary),
                  ],
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}
