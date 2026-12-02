// 트윈쉽스 사업 방향(2025 → 2026)을 "트윈쉽스 지금" 탭에 보여 주는 데이터.
// 웹 web/src/lib/twinships.ts 와 같은 내용입니다. 바뀌면 두 파일을 함께 고치세요.
// 출처: 트윈쉽스 홈페이지의 회사 소개 · 전략 섹션을 직접 읽고 우리 말로 짧게 정리했습니다(원문을 그대로 옮기지 않음).

/// 카드를 누르면 이어서 볼 것.
/// - 배([vesselSlug]): 앱의 배 상세로 갑니다.
/// - 보기 방식(실물 · 면 · 선 · 점): 3D 쇼룸은 웹에만 있어서 웹 쇼룸을 엽니다.
class NowAction {
  const NowAction.vessel(String slug, this.label) : vesselSlug = slug;
  const NowAction.look(this.label) : vesselSlug = null;

  final String? vesselSlug;
  final String label;

  bool get isVessel => vesselSlug != null;
}

class NowItem {
  const NowItem({required this.tag, required this.title, required this.body, this.action});
  final String tag;
  final String title;
  final String body;
  final NowAction? action;
}

class NowYear {
  const NowYear({required this.year, required this.label, required this.items});
  final String year;
  final String label;
  final List<NowItem> items;
}

class TwinshipsNow {
  static const source = 'https://www.twinships.co.kr/';
  static const checkedAt = '2026-12-02';
  static const mission = '중소 조선 산업의 디지털 전환';

  static const years = [
    NowYear(
      year: '2025',
      label: '기반을 쌓은 해',
      items: [
        NowItem(
          tag: 'PORTFOLIO',
          title: '특수목적 선박으로 확장',
          body: '잠수지원 고속단정, 방산 선박, 해상풍력 인력이송선(CTV), 부유물 처리선, 해녀지원선을 개발했어요.',
          action: NowAction.vessel('wind_ctv', '인력이송선 보기'),
        ),
        NowItem(
          tag: 'CONTRACT',
          title: '선박 안전 기술 계약',
          body: '한국해양교통안전공단(KOMSA)과 알루미늄 어선 구조강도 검토, 선박 설계 · 복원성 계산 기술 계약을 맺었어요.',
          action: NowAction.look('선으로 구조 보기'),
        ),
        NowItem(
          tag: 'AI R&D',
          title: '사진을 3D 로, Scan-to-3D',
          body: '사진을 3D 모델로 자동으로 바꾸는 AI 를 연구하고 있어요(목표 대비 절반 달성).',
          action: NowAction.look('점 구름으로 보기'),
        ),
      ],
    ),
    NowYear(
      year: '2026',
      label: '실행으로 옮기는 해',
      items: [
        NowItem(
          tag: 'SPECIAL VESSEL',
          title: '특수선 · 방산 수주',
          body: '해녀지원선과 방위사업처럼 난도 높은 특수선을 기획하고 설계해요.',
          action: NowAction.vessel('haenyeo_support', '해녀작업지원선 보기'),
        ),
        NowItem(
          tag: 'AI & SAFETY',
          title: 'AI 도면 · 안전 점검',
          body: '사진 기반 3D 도면 자동 생성, 사업계획서 작성 · 법규 점검 자동화, 안전성 시뮬레이션을 상용화하려 해요.',
          action: NowAction.look('면으로 형상 보기'),
        ),
        NowItem(
          tag: 'JEJU',
          title: '제주 전기선박 특구',
          body: '해양레저선박 부문 특구사업자로 전기추진 선박의 실증과 보급을 이끌어요.',
          action: NowAction.vessel('electric_yacht', '전기추진 레저선 보기'),
        ),
      ],
    ),
  ];
}
