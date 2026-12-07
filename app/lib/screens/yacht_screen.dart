import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import '../brand.dart';
import '../config.dart';
import '../links.dart';
import '../theme.dart';
import '../twinships.dart';
import '../vessels.dart';
import '../widgets/state_views.dart';
import '../widgets/vessel_widgets.dart';
import 'vessel_showroom_screen.dart';

/// 요트 주문제작 탭: 소개 → "3D 로 꾸며 보기" → 트윈쉽스 문의. (웹 /yacht 와 같은 내용 · 같은 문구)
/// 3D 꾸미기 · 층별 배치도 · 고른 사양은 웹 화면(/embed/yacht)을 웹뷰로 띄웁니다 — 배 상세의 "3D · 도면 보기" 와 같은 방식.
/// 이 앱은 연락처를 받지 않습니다. 실제 상담은 트윈쉽스 공식 홈페이지로 보냅니다.
class YachtScreen extends StatelessWidget {
  const YachtScreen({super.key});

  static const _eyebrow = TextStyle(fontSize: 12, letterSpacing: 2, color: AppColors.secondary, fontWeight: FontWeight.w700);

  void _openStudio(BuildContext context) {
    Navigator.of(context).push(
      MaterialPageRoute(
        builder: (_) => VesselShowroomScreen(title: VesselBrand.tabYacht, url: yachtStudioUrl(Config.webUrl)),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      child: ListView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 32),
        children: [
          CenteredBody(
            maxWidth: 760,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(VesselBrand.yachtEyebrow, style: _eyebrow),
                const SizedBox(height: 8),
                Text.rich(
                  TextSpan(
                    children: [
                      TextSpan(text: '${VesselBrand.yachtHeadline[0]}\n'),
                      TextSpan(text: VesselBrand.yachtHeadline[1], style: const TextStyle(color: AppColors.secondary)),
                    ],
                  ),
                  style: const TextStyle(fontSize: 28, fontWeight: FontWeight.w800, height: 1.25),
                ),
                const SizedBox(height: 8),
                const Text(VesselBrand.yachtIntro, style: TextStyle(color: AppColors.muted, height: 1.5)),
                const SizedBox(height: 12),
                // 실제 판매 · 주문으로 오해하지 않도록 위쪽에 함께 보여 줍니다(웹과 같음)
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                  decoration: BoxDecoration(
                    border: Border.all(color: AppColors.line),
                    borderRadius: BorderRadius.circular(AppRadius.card),
                  ),
                  child: const Text(VesselBrand.yachtNote, style: TextStyle(fontSize: 12, color: AppColors.muted, height: 1.4)),
                ),
                const SizedBox(height: 20),
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        for (var i = 0; i < VesselBrand.yachtSteps.length; i++)
                          Padding(
                            padding: const EdgeInsets.only(bottom: 12),
                            child: Row(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Tag(twoDigit(i), color: AppColors.secondary, background: AppColors.secondarySoft),
                                const SizedBox(width: 10),
                                Expanded(child: Text(VesselBrand.yachtSteps[i], style: const TextStyle(fontSize: 14, height: 1.45))),
                              ],
                            ),
                          ),
                        const SizedBox(height: 4),
                        SizedBox(
                          width: double.infinity,
                          child: FilledButton.icon(
                            onPressed: () => _openStudio(context),
                            icon: const Icon(Icons.view_in_ar, size: 18),
                            label: const Text(VesselBrand.yachtOpen),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 32),
                const Text('TWINSHIPS → CONTACT', style: _eyebrow),
                const SizedBox(height: 8),
                Text.rich(
                  TextSpan(
                    children: [
                      TextSpan(text: '${VesselBrand.yachtCtaTitle[0]}\n'),
                      TextSpan(text: VesselBrand.yachtCtaTitle[1], style: const TextStyle(color: AppColors.secondary)),
                    ],
                  ),
                  style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w800, height: 1.3),
                ),
                const SizedBox(height: 8),
                const Text(VesselBrand.yachtCtaBody, style: TextStyle(color: AppColors.muted, height: 1.5)),
                const SizedBox(height: 16),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    // 주소는 코드에 적은 공식 링크지만, 다른 링크와 같은 검사(https 만)를 거쳐 엽니다(links.dart)
                    if (safeLink(yachtContact.href) case final contact?)
                      FilledButton.icon(
                        onPressed: () => launchUrl(contact, mode: LaunchMode.externalApplication),
                        icon: const Icon(Icons.open_in_new, size: 16),
                        label: const Text(VesselBrand.yachtCtaButton),
                      ),
                    if (safeLink(yachtVideo.href) case final video?)
                      OutlinedButton.icon(
                        onPressed: () => launchUrl(video, mode: LaunchMode.externalApplication),
                        icon: const Icon(Icons.play_circle_outline, size: 16),
                        label: Text(yachtVideo.label),
                      ),
                  ],
                ),
                const SizedBox(height: 8),
                const Text(VesselBrand.yachtCtaNote, style: TextStyle(fontSize: 12, color: AppColors.muted)),
                const SizedBox(height: 24),
                const LearningNote(),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
