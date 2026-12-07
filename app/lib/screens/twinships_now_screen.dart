import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import '../controllers/now_controller.dart';
import '../links.dart';
import '../theme.dart';
import '../twinships.dart';
import '../widgets/load_more_footer.dart';
import '../widgets/state_views.dart';
import '../widgets/vessel_widgets.dart';

/// 트윈쉽스 지금 탭: 사업 방향 카드. (웹 홈의 "02 · TWINSHIPS NOW" 섹션과 같은 내용)
/// 카드는 서버(GET /now)에서 받습니다 — 관리자가 웹 /admin 에서 고치면 여기에도 보입니다.
/// 카드를 누르면 관련 기사나 트윈쉽스 공식 자료를 바깥 브라우저로 엽니다(웹과 같음).
class TwinshipsNowScreen extends StatelessWidget {
  const TwinshipsNowScreen({super.key, required this.now});
  final NowController now;

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(listenable: now, builder: (context, _) => _body());
  }

  Widget _body() {
    final years = groupByYear(now.items);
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
                Text.rich(
                  TextSpan(
                    children: [
                      // 연도는 카드에서 뽑습니다(관리자가 새 해의 카드를 더하면 제목도 따라감)
                      TextSpan(text: '${yearRange(years.map((y) => y.year))},\n'),
                      const TextSpan(text: '트윈쉽스가 가는 길.', style: TextStyle(color: AppColors.secondary)),
                    ],
                  ),
                  style: const TextStyle(fontSize: 28, fontWeight: FontWeight.w800, height: 1.25),
                ),
                const SizedBox(height: 8),
                const Text(
                  '목표는 ${TwinshipsNow.mission}. 카드를 누르면 관련 기사나 트윈쉽스 공식 자료가, ▶ 버튼을 누르면 트윈쉽스 공식 유튜브 영상이 브라우저로 열려요.',
                  style: TextStyle(color: AppColors.muted, height: 1.5),
                ),
                if (years.isEmpty) ...[
                  const SizedBox(height: 28),
                  const Text('지금 보여 드릴 소식이 없어요.', style: TextStyle(color: AppColors.muted)),
                ],
                for (final y in years) ...[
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
                      child: _NowCard(item: item),
                    ),
                ],
                LoadMoreFooter(hasMore: now.hasMore, loadingMore: now.loadingMore, onPressed: now.loadMore),
                if (now.moreError case final e?)
                  Text('더 불러오지 못했어요: $e', style: const TextStyle(fontSize: 13, color: AppColors.muted)),
                const SizedBox(height: 8),
                Text(
                  '출처: 트윈쉽스 홈페이지 회사 소개 · 전략 섹션을 요약 (${TwinshipsNow.checkedAt} 확인)'
                  '${!now.fromServer && now.error != null ? ' · 서버에 닿지 못해 처음 카드를 보여 주는 중이에요' : ''}',
                  style: const TextStyle(fontSize: 12, color: AppColors.muted),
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

/// 사업 동향 카드. 카드 전체가 링크(누를 곳을 크게) — 기사 · 공식 자료를 바깥 브라우저로.
class _NowCard extends StatelessWidget {
  const _NowCard({required this.item});
  final NowItem item;

  @override
  Widget build(BuildContext context) {
    final link = item.link;
    final news = link.kind == NowLinkKind.news;
    return Card(
      child: InkWell(
        // 서버에서 온 주소는 https 일 때만 엽니다(links.dart)
        onTap: () {
          final uri = safeLink(link.href);
          if (uri != null) launchUrl(uri, mode: LaunchMode.externalApplication);
        },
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
              const SizedBox(height: 12),
              const Divider(height: 1, color: AppColors.line),
              const SizedBox(height: 10),
              Row(
                children: [
                  // 기사(신문)인지 공식 자료(문서)인지 아이콘으로 구분
                  Icon(news ? Icons.newspaper : Icons.description_outlined, size: 16, color: AppColors.secondary),
                  const SizedBox(width: 6),
                  Expanded(
                    child: Text(
                      link.label,
                      style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: AppColors.secondary),
                    ),
                  ),
                  const Icon(Icons.open_in_new, size: 16, color: AppColors.secondary),
                ],
              ),
              // 공식 영상은 카드와 따로 누르는 버튼(카드를 누르면 위 자료, 이 버튼을 누르면 영상)
              if (item.video case final video?) ...[
                const SizedBox(height: 10),
                OutlinedButton.icon(
                  onPressed: () {
                    final uri = safeLink(video.href);
                    if (uri != null) launchUrl(uri, mode: LaunchMode.externalApplication);
                  },
                  icon: const Icon(Icons.play_circle_outline, size: 18),
                  label: Text(video.label, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
                  style: OutlinedButton.styleFrom(
                    foregroundColor: AppColors.secondary,
                    side: const BorderSide(color: AppColors.secondarySoft),
                    shape: const StadiumBorder(),
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                    visualDensity: VisualDensity.compact,
                  ),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}
