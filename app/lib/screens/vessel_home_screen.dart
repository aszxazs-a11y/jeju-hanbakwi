import 'package:flutter/material.dart';

import '../brand.dart';
import '../controllers/vessel_data_controller.dart';
import '../theme.dart';
import '../widgets/state_views.dart';
import '../widgets/vessel_widgets.dart';
import 'vessel_detail_screen.dart';

/// 쇼룸 탭: 제목 → 배 다섯 척(누르면 상세) → 01 소개 → 해녀 숫자(공공데이터).
/// 웹 홈(app/page.tsx)의 쇼룸 · 소개 · 해녀 숫자와 같은 순서입니다. 3D 쇼룸 대신 배 카드로 고릅니다.
/// (12-02: 웹에서 마을 검색 · 바다 장면 미리보기를 빼서 앱도 뺐습니다)
class VesselHomeScreen extends StatelessWidget {
  const VesselHomeScreen({super.key, required this.data});
  final VesselDataController data;

  @override
  Widget build(BuildContext context) {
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
                      VesselBrand.eyebrow,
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
                    const SizedBox(height: 8),
                    const Text(VesselBrand.showroomHint, style: TextStyle(color: AppColors.muted, height: 1.5)),
                    const SizedBox(height: 20),
                    if (data.loading)
                      const Padding(padding: EdgeInsets.all(32), child: LoadingView())
                    else if (data.vessels.isEmpty)
                      const EmptyView(message: '보여 줄 배가 없어요.')
                    else
                      _VesselGrid(data: data),
                    const SizedBox(height: 28),
                    const Text(
                      '01 · ABOUT',
                      style: TextStyle(fontSize: 12, letterSpacing: 2, color: AppColors.secondary, fontWeight: FontWeight.w700),
                    ),
                    const SizedBox(height: 8),
                    const Text('제주 바다에 필요한 배 다섯 척.', style: TextStyle(fontSize: 20, fontWeight: FontWeight.w800)),
                    const SizedBox(height: 8),
                    const Text(VesselBrand.intro, style: TextStyle(color: AppColors.muted, height: 1.5)),
                    const SizedBox(height: 6),
                    const Text('만든 사람: ${VesselBrand.author}', style: TextStyle(fontSize: 13, color: AppColors.muted)),
                    const SizedBox(height: 6),
                    if (!data.loading) DataSourceNote(fromServer: data.fromServer, error: data.error),
                    const SizedBox(height: 24),
                    const _HaenyeoNumbers(),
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
}

/// 배 카드 격자. 폰은 한 줄에 한 장, 넓은 화면은 두 장씩.
class _VesselGrid extends StatelessWidget {
  const _VesselGrid({required this.data});
  final VesselDataController data;

  @override
  Widget build(BuildContext context) {
    final columns = MediaQuery.sizeOf(context).width >= 768 ? 2 : 1;
    final cards = [
      for (var i = 0; i < data.vessels.length; i++)
        VesselCard(
          vessel: data.vessels[i],
          index: i,
          onTap: () => openVesselDetail(context, data.vessels[i].slug, data),
        ),
    ];
    final rows = <Widget>[];
    for (var i = 0; i < cards.length; i += columns) {
      final cells = [
        for (var c = 0; c < columns; c++) Expanded(child: i + c < cards.length ? cards[i + c] : const SizedBox()),
      ];
      rows.add(
        Padding(
          padding: const EdgeInsets.only(bottom: 12),
          // 카드 높이가 제각각이어도 잘리지 않게 Row 로 묶습니다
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
            const SizedBox(height: 4),
            const Text('줄어드는 해녀, 배가 도울 수 있는 일.', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w800)),
            const SizedBox(height: 12),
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
