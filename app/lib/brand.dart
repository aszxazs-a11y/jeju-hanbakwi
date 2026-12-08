/// 서비스 이름과 화면 문구. 수강생이 자기 서비스로 바꿀 때 여기만 고치면 됩니다.
/// (강사 샘플 "제주 한 바퀴" 화면이 쓰는 문구. 샘플 화면과 그 테스트가 그대로 돌도록 남겨 둡니다)
class Brand {
  static const String name = '제주 한 바퀴';
  static const String greeting = '어디로 한 바퀴 돌까요?';
  static const String searchHint = '가고 싶은 곳, 하고 싶은 것을 검색해 보세요';
  static const String aiCardTitle = 'AI에게 일정 맡기기';
  static const String aiCardBody = '누구와, 며칠, 어떤 여행인지만 알려 주세요.\n하루하루 코스를 짜 드려요.';
  static const String loginNeedTitle = '로그인이 필요해요';
  static const String loginNeedBody = '찜하기와 일정 저장은 로그인 후에 쓸 수 있어요.\n"내 여행" 탭에서 구글로 로그인해 주세요.';
  static const String loginNotReady = '로그인 설정이 아직 없어요';
}

/// 내 서비스(트윈쉽스 제주 선박 3D 쇼룸) 문구. 웹 web/src/lib/brand.ts 와 같은 문구를 씁니다.
class VesselBrand {
  static const String name = '트윈쉽스 제주 선박 3D 쇼룸';
  static const String subtitle = 'JEJU VESSEL SHOWROOM';
  static const List<String> headline = ['트윈쉽스', '제주 선박 3D 쇼룸.'];
  static const String intro =
      '해녀를 돕는 배, 바다 쓰레기를 걷는 배, 해상풍력 단지로 사람을 나르는 배, 조용히 바다를 즐기는 배. '
      '제주 바다에 필요한 배 다섯 척을 개념 모형으로 띄워 봤어요.';
  static const String eyebrow = 'JEJU SEA → CONCEPT VESSEL';
  // 앱에는 3D 쇼룸이 없어서 배 카드로 대신 고릅니다. (3D 는 웹 쇼룸)
  static const String showroomHint = '배를 누르면 하는 일 · 필요한 까닭 · 개념 치수를 볼 수 있어요.';
  // 하단 탭 이름. 웹 상단 메뉴(NAV_ITEMS)와 같은 세 칸 (바다 장면 화면은 12-02 에 뺌, 셋째 칸은 12-07 요트 → 12-08 전기 관광선)
  static const String tabShowroom = '쇼룸';
  static const String tabNow = '트윈쉽스 지금';
  static const String tabYacht = '전기 관광선';
  // 전기 관광선 탭 — 웹 brand.ts 의 YACHT 와 같은 문구. 3D · 배치도 · 고른 사양은 웹 화면(/embed/yacht)을 웹뷰로 띄웁니다.
  // 12-08 전면 교체: 개인 요트 주문제작 → 제주 전기추진선박 특구(후보 과제)의 실증 선박 '레저관광선'
  // 12-08 현업 재검토: 트윈쉽스는 배를 파는 쪽이 아니라 설계 · 감리를 맡는 쪽 → 설계 회사의 눈으로 그린 기본안
  static const String yachtEyebrow = 'JEJU E-LEISURE VESSEL → DESIGN BRIEF';
  static const List<String> yachtHeadline = ['전기 레저 관광선,', '맞춤 설계 제작'];
  static const String yachtIntro =
      "특구 후보 과제는 실증 선박 '레저관광선'의 기본 · 상세설계와 감리를 제주 본사 선박 설계 회사에서 맡도록 적었어요. 설계 옵션, 기본설계 산출물(배치도), 선사에게 받아야 할 운항 조건을 한 화면에 그려 봤어요.";
  static const String yachtNote = '학습용 · 실제 설계 아님 · 트윈쉽스 공식 페이지 아님 · 특구는 2025-11 공고 기준 후보 과제(최종 지정 확인 전)';
  static const String yachtOpen = '3D 로 기본안 보기';
  static const List<String> yachtSteps = [
    '설계를 크게 바꾸는 순서로 정해요: 충전 방식(항만 / 선박 간) → 승하선 → 실내 좌석 → 위층',
    '3D 와 층별 배치도(기본설계의 일반배치도)로 확인하고, 설계 단계마다 나오는 것을 봐요',
    '선사가 채울 운항 조건 빈칸이 담긴 설계 의뢰 메모를 복사해 문의에 붙여 넣어요',
  ];
  static const List<String> yachtCtaTitle = ['레저관광선 설계,', '트윈쉽스와 함께하세요.'];
  static const String yachtCtaBody = '트윈쉽스는 제주에 본사를 둔 선박 설계 회사로, 전기추진 쌍동선을 설계해 왔어요. 실제 상담은 트윈쉽스 공식 홈페이지 문의로 해 주세요.';
  static const String yachtCtaButton = '트윈쉽스에 문의하기';
  static const String yachtCtaNote = '바깥 브라우저로 트윈쉽스 공식 홈페이지가 열려요. 이 앱은 연락처를 받지 않아요.';
  // 오른쪽 아래 동그라미 챗봇 문구 — 웹 CHAT 과 같음 (12-03: 탭 칸 대신 동그라미 버튼으로)
  static const String chatTitle = '배 설계 도우미';
  static const String chatButton = '배에 대해 물어보기';
  static const String chatGreeting = '쇼룸의 배 다섯 척과 개념 도면에 대해 물어보세요. 서버의 배 자료와 도면 용어집을 찾아보고 답해요.';
  static const String chatCaution = '학습용 · 개념 모형 기준, 실제 설계 · 법규 판정 아님. AI 답은 틀릴 수 있어요.';
  // 첫 화면에 보이는 만든 사람 이름 (개인 결과물임을 드러내려고 둡니다)
  static const String author = '이한길';
  // 실제 회사 설계 · 공식 안내로 오해하지 않도록 화면 아래에 보여 줍니다.
  static const String learningNote =
      '학습용 결과물입니다. 배 그림 · 치수 · 위치는 개념(가정)이며 트윈쉽스의 실제 설계나 운항 정보가 아닙니다.';
}
