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

/// 내 서비스(트윈쉽스가 그리는 제주의 배) 문구. 웹 web/src/lib/brand.ts 와 같은 문구를 씁니다.
class VesselBrand {
  static const String name = '트윈쉽스가 그리는 제주의 배';
  static const String subtitle = 'JEJU VESSEL SHOWROOM';
  static const List<String> headline = ['트윈쉽스가 그리는', '제주의 배.'];
  static const String intro =
      '해녀를 돕는 배, 바다 쓰레기를 걷는 배, 해상풍력 단지로 사람을 나르는 배, 조용히 바다를 즐기는 배. '
      '제주 바다에 필요한 배 다섯 척을 개념 모형으로 띄워 봤어요.';
  static const String eyebrow = 'JEJU SEA → CONCEPT VESSEL';
  // 앱에는 3D 쇼룸이 없어서 배 카드로 대신 고릅니다. (3D 는 웹 쇼룸)
  static const String showroomHint = '배를 누르면 하는 일 · 필요한 까닭 · 개념 치수를 볼 수 있어요.';
  // 하단 탭 이름. 웹 상단 메뉴(NAV_ITEMS)와 같은 세 칸 (바다 장면 화면은 12-02 에 뺌)
  static const String tabShowroom = '쇼룸';
  static const String tabNow = '트윈쉽스 지금';
  static const String tabLab = '점검 LAB';
  // 점검 LAB(배 설계 상담 챗봇) 문구 — 웹 LAB 과 같음
  static const String labEyebrow = '03 · DESIGN LAB';
  static const List<String> labHeadline = ['배에게 묻고,', '도면으로 확인하기.'];
  static const String labIntro =
      '쇼룸의 배 다섯 척과 개념 도면에 대해 물어보세요. AI 가 서버의 배 자료와 도면 용어집을 직접 찾아보고, 그 내용만으로 답해요.';
  static const String labCaution = '학습용 · 개념 모형 자료 기준이며 실제 설계 · 법규 · 안전 판정이 아니에요. AI 답은 틀릴 수 있어요.';
  // 첫 화면에 보이는 만든 사람 이름 (개인 결과물임을 드러내려고 둡니다)
  static const String author = '이한길';
  // 실제 회사 설계 · 공식 안내로 오해하지 않도록 화면 아래에 보여 줍니다.
  static const String learningNote =
      '학습용 결과물입니다. 배 그림 · 치수 · 위치는 개념(가정)이며 트윈쉽스의 실제 설계나 운항 정보가 아닙니다.';
}
