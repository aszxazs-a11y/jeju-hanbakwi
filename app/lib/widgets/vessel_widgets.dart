import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';

import '../brand.dart';
import '../models/vessel.dart';
import '../theme.dart';
import '../vessels.dart';

/// 배 그림. 앱에 넣어 둔 SVG 를 그리고, 없으면 바다색 대체 그림. (웹의 SpotImage 와 같은 역할)
class VesselImage extends StatelessWidget {
  const VesselImage({super.key, required this.imageUrl, this.aspectRatio = 5 / 3});
  final String? imageUrl;
  final double aspectRatio;

  @override
  Widget build(BuildContext context) {
    final asset = vesselAssetPath(imageUrl);
    return AspectRatio(
      aspectRatio: aspectRatio,
      child: asset == null ? const _SeaFallback() : SvgPicture.asset(asset, fit: BoxFit.cover),
    );
  }
}

class _SeaFallback extends StatelessWidget {
  const _SeaFallback();

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [AppColors.seaLight, AppColors.seaDeep],
        ),
      ),
      child: Center(child: Icon(Icons.directions_boat, size: 40, color: AppColors.ink.withValues(alpha: 0.35))),
    );
  }
}

/// 작은 알약 꼬리표. (카드의 영문 분류 · 번호)
class Tag extends StatelessWidget {
  const Tag(this.text, {super.key, required this.color, required this.background});
  final String text;
  final Color color;
  final Color background;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
      decoration: BoxDecoration(color: background, borderRadius: BorderRadius.circular(AppRadius.pill)),
      child: Text(text, style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: color)),
    );
  }
}

/// 특수선 카드. 번호 · 이름 · 하는 일 · 개념 치수. 누르면 배 상세로 갑니다.
class VesselCard extends StatelessWidget {
  const VesselCard({super.key, required this.vessel, required this.index, required this.onTap});
  final Vessel vessel;
  final int index; // 웹 쇼룸의 01 · 02 … 번호와 맞춥니다
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final size = formatAssumedSize(vessel);
    return Card(
      child: InkWell(
        onTap: onTap,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            VesselImage(imageUrl: vessel.imageUrl),
            Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Tag(twoDigit(index), color: AppColors.secondary, background: AppColors.secondarySoft),
                      const SizedBox(width: 8),
                      Expanded(child: Text(vessel.name, style: const TextStyle(fontWeight: FontWeight.w700))),
                      const Icon(Icons.chevron_right, color: AppColors.muted),
                    ],
                  ),
                  const SizedBox(height: 6),
                  Text(
                    vessel.role,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(fontSize: 14, color: AppColors.muted),
                  ),
                  if (size.isNotEmpty) ...[
                    const SizedBox(height: 6),
                    Text('개념 치수 · $size', style: const TextStyle(fontSize: 12, color: AppColors.muted)),
                  ],
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// 지금 보이는 데이터가 서버(DB)에서 왔는지, 임시 데이터인지 알려 주는 한 줄. (사실을 숨기지 않습니다)
class DataSourceNote extends StatelessWidget {
  const DataSourceNote({super.key, required this.fromServer, this.error});
  final bool fromServer;
  final String? error;

  @override
  Widget build(BuildContext context) {
    return Text(
      fromServer ? '● 서버(DB)에서 받은 데이터' : '● 임시 데이터로 보여 주는 중${error != null ? ' ($error)' : ''}',
      style: TextStyle(fontSize: 12, color: fromServer ? AppColors.secondary : AppColors.primary),
    );
  }
}

/// 모든 화면 아래의 학습용 안내.
class LearningNote extends StatelessWidget {
  const LearningNote({super.key});

  @override
  Widget build(BuildContext context) {
    return const Text(VesselBrand.learningNote, style: TextStyle(fontSize: 12, color: AppColors.muted));
  }
}
