// 트윈쉽스 사업 방향(2025 → 2026)을 "트윈쉽스 지금" 탭에 보여 주는 데이터.
// 웹 web/src/lib/twinships.ts 와 같은 내용입니다. 바뀌면 두 파일을 함께 고치세요.
// 출처: 트윈쉽스 홈페이지의 회사 소개 · 전략 섹션을 직접 읽고 우리 말로 짧게 정리했습니다(원문을 그대로 옮기지 않음).

/// 카드를 누르면 바깥 브라우저로 여는 관련 자료. (12-03: 배로 잇던 것을 자료 링크로 바꿈)
/// - news: 트윈쉽스가 직접 나오는 기사만(협력사만 나오는 기사는 오해를 부를 수 있어 넣지 않음)
/// - official: 기사가 없으면 공식 홈페이지에서 그 내용이 적힌 부분(#제목 id)으로 바로 갑니다.
/// - video: 트윈쉽스 공식 유튜브(@DTwinships)에 회사가 직접 올린 영상. 카드의 두 번째 링크로만 씁니다.
enum NowLinkKind { news, official, video }

class NowLink {
  const NowLink(this.href, this.kind, this.label);
  final String href;
  final NowLinkKind kind;
  final String label;
}

/// link = 카드를 누르면 여는 자료, video = 카드 안에서 따로 누르는 공식 영상(있을 때만)
class NowItem {
  const NowItem({required this.tag, required this.title, required this.body, required this.link, this.video});
  final String tag;
  final String title;
  final String body;
  final NowLink link;
  final NowLink? video;
}

class NowYear {
  const NowYear({required this.year, required this.label, required this.items});
  final String year;
  final String label;
  final List<NowItem> items;
}

/// 공식 홈페이지 '2025 → 2026 전략' 부분: 계약 · AI · 특구 원문이 여기에 있음
const _strategy = NowLink('https://www.twinships.co.kr/#strategy-title', NowLinkKind.official, '공식 홈페이지 · 2025 → 2026 전략');

// 트윈쉽스 공식 유튜브 영상 (2026-12-04 영상 페이지에서 제목 · 채널 확인, docs/research/youtube-findings.md)
// 중소조선연구원 장비 x 트윈쉽스 핸드헬드 3D 스캐너 역설계 소개. 홈페이지의 '사진 → 3D AI' 와는 다른 기술이라 이름표에 '3D 스캔 역설계'라고 적음
const _videoScan = NowLink('https://www.youtube.com/watch?v=r0sW7Cnl2Ow', NowLinkKind.video, '트윈쉽스 유튜브 · 3D 스캔 역설계 영상 (2025년 8월)');
// 완전 전기추진 쌍동선 요트 BETA 6 홍보 영상. 특구 사업 영상은 아니고 전기추진 선박 설계 결과물
const _videoBeta6 = NowLink('https://www.youtube.com/watch?v=TE3-qnhdssw', NowLinkKind.video, '트윈쉽스 유튜브 · 전기추진 쌍동선 BETA 6 (2024년 5월)');

class TwinshipsNow {
  static const source = 'https://www.twinships.co.kr/';
  static const checkedAt = '2026-12-03';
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
          link: NowLink('https://www.twinships.co.kr/#jeju-title', NowLinkKind.official, '공식 홈페이지 · 제주의 특수목적 선박'),
        ),
        NowItem(
          tag: 'CONTRACT',
          title: '선박 안전 기술 계약',
          body: '한국해양교통안전공단(KOMSA)과 알루미늄 어선 구조강도 검토, 선박 설계 · 복원성 계산 기술 계약을 맺었어요.',
          link: _strategy,
        ),
        NowItem(
          tag: 'AI R&D',
          title: '사진을 3D 로, Scan-to-3D',
          body: '사진을 3D 모델로 자동으로 바꾸는 AI 를 연구하고 있어요(목표 대비 절반 달성).',
          link: _strategy,
          video: _videoScan,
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
          // 트윈쉽스 대표가 해녀선용 전기선박을 이야기한 인터뷰(제11회 국제 e-모빌리티엑스포)
          link: NowLink(
            'https://www.energydaily.co.kr/news/articleView.html?idxno=146131',
            NowLinkKind.news,
            '에너지데일리 · 해녀선 전기선박 인터뷰 (2024-05-03)',
          ),
        ),
        NowItem(
          tag: 'AI & SAFETY',
          title: 'AI 도면 · 안전 점검',
          body: '사진 기반 3D 도면 자동 생성, 사업계획서 작성 · 법규 점검 자동화, 안전성 시뮬레이션을 상용화하려 해요.',
          link: _strategy,
        ),
        NowItem(
          tag: 'JEJU',
          title: '제주 전기선박 특구',
          body: '해양레저선박 부문 특구사업자로 전기추진 선박의 실증과 보급을 이끌어요.',
          link: _strategy,
          video: _videoBeta6,
        ),
      ],
    ),
  ];
}
