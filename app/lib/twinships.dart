// 트윈쉽스 사업 방향(2025 → 2026)을 "트윈쉽스 지금" 탭에 보여 주는 데이터.
// 12-07 부터 카드는 서버(GET /now, DB now_items)에서 받고, 관리자가 웹 /admin 에서 고칩니다.
// 이 파일의 카드 6장은 "처음 카드"이자 서버에 닿지 못할 때 보여 줄 임시 데이터입니다(웹 twinships.ts · DB 004_admin.sql 과 같은 내용).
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

  factory NowLink.fromJson(Map<String, dynamic> j) => NowLink(
    j['href'] as String,
    // 모르는 종류가 오면 공식 자료로(앱이 죽지 않게)
    NowLinkKind.values.firstWhere((k) => k.name == j['kind'], orElse: () => NowLinkKind.official),
    (j['label'] ?? '') as String,
  );
}

/// link = 카드를 누르면 여는 자료, video = 카드 안에서 따로 누르는 공식 영상(있을 때만)
/// id · year 는 서버(GET /now)에서 받은 카드에만 의미가 있습니다(코드에 적은 처음 카드는 [TwinshipsNow.fallbackItems] 에서 붙임).
class NowItem {
  const NowItem({
    required this.tag,
    required this.title,
    required this.body,
    required this.link,
    this.video,
    this.id = 0,
    this.year = '',
  });
  final int id;
  final String year;
  final String tag;
  final String title;
  final String body;
  final NowLink link;
  final NowLink? video;

  /// 서버가 주는 모양 (docs/api.md 의 NowItem)
  factory NowItem.fromJson(Map<String, dynamic> j) => NowItem(
    id: j['id'] as int,
    year: j['year'] as String,
    tag: j['tag'] as String,
    title: j['title'] as String,
    body: (j['body'] ?? '') as String,
    link: NowLink.fromJson(j['link'] as Map<String, dynamic>),
    video: j['video'] == null ? null : NowLink.fromJson(j['video'] as Map<String, dynamic>),
  );

  NowItem _withIdYear(int id, String year) =>
      NowItem(id: id, year: year, tag: tag, title: title, body: body, link: link, video: video);
}

/// 해마다 붙이는 짧은 설명. 새 해의 카드가 생기면 한 줄 더합니다(없으면 연도만 보임). 웹 YEAR_LABELS 와 같음
const yearLabels = {'2025': '기반을 쌓은 해', '2026': '실행으로 옮기는 해'};

/// 카드를 연도별로 묶습니다. 연도는 오래된 해부터, 한 해 안에서는 받은 순서 그대로. (웹 groupByYear 와 같음)
List<NowYear> groupByYear(List<NowItem> items) {
  final years = items.map((i) => i.year).toSet().toList()..sort();
  return [
    for (final y in years) NowYear(year: y, label: yearLabels[y] ?? '', items: items.where((i) => i.year == y).toList()),
  ];
}

/// 화면 제목의 연도 범위: ['2025','2026'] → '2025 → 2026', 한 해뿐이면 그 해, 없으면 '지금'. (웹 yearRange 와 같음)
/// 관리자가 새 해의 카드를 더하면 제목도 따라가게 카드에서 뽑습니다.
String yearRange(Iterable<String> years) {
  final sorted = years.where((y) => RegExp(r'^\d{4}$').hasMatch(y)).toSet().toList()..sort();
  if (sorted.isEmpty) return '지금';
  return sorted.length == 1 ? sorted.first : '${sorted.first} → ${sorted.last}';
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

/// 요트 주문제작 탭의 문의 · 영상 링크 (웹 yacht.ts 의 YACHT_CTA 와 같음). 실제 상담은 이 앱이 아니라 공식 홈페이지 문의 부분으로.
const yachtContact = NowLink('https://www.twinships.co.kr/#contact-title', NowLinkKind.official, '트윈쉽스에 문의하기');
const yachtVideo = _videoBeta6;

class TwinshipsNow {
  /// 서버에 닿지 못할 때 쓰는 처음 카드 6장. 번호는 DB 와 같은 1~6.
  static List<NowItem> get fallbackItems {
    var id = 0;
    return [
      for (final y in years)
        for (final item in y.items) item._withIdYear(++id, y.year),
    ];
  }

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
