// 서비스 이름과 문구를 한 곳에 모았습니다. 브랜드를 바꾸려면 여기만 고치세요.
// 주제: 트윈쉽스가 설계하는 제주의 배를 3D 바다 쇼룸에서 가까이 보여 주기 (docs/PLAN.md)
export const BRAND = {
  name: "트윈쉽스 제주 선박 3D 쇼룸",
  // 헤더 서비스 이름 옆 작은 영문 부제, 쇼룸 위 고정폭 라벨
  subtitle: "JEJU VESSEL SHOWROOM",
  eyebrow: "JEJU SEA → CONCEPT VESSEL",
  // 쇼룸 큰 제목 두 줄(둘째 줄은 청록)
  headline: ["트윈쉽스", "제주 선박 3D 쇼룸."],
  tagline: "학습용 개념 모형",
  description: "트윈쉽스가 설계하는 제주의 배를 3D 바다 위에 띄워 가까이 둘러봅니다. (학습용 개념 모형, 실제 설계 아님)",
  intro:
    "해녀를 돕는 배, 바다 쓰레기를 걷는 배, 해상풍력 단지로 사람을 나르는 배, 조용히 바다를 즐기는 배. 제주 바다에 필요한 배 다섯 척을 개념 모형으로 띄워 봤어요.",
  // 첫 화면에 보이는 만든 사람 이름 (개인 결과물임을 드러내려고 둡니다)
  author: "이한길",
  // 실제 회사 설계 · 공식 안내로 오해하지 않도록 모든 화면 아래에 보여 줍니다.
  learningNote:
    "학습용 결과물입니다. 배 그림 · 치수 · 위치는 개념(가정)이며 트윈쉽스의 실제 설계나 운항 정보가 아닙니다.",
};

// 상단 메뉴·하단 탭에서 함께 쓰는 메뉴 목록. 앞의 둘은 홈 안의 섹션, 셋째는 전기 레저관광선 구성안 화면(/yacht).
// (12-03: 챗봇은 메뉴 칸 대신 모든 화면 오른쪽 아래 동그라미 버튼으로)
export const NAV_ITEMS = [
  { href: "/#showroom", label: "쇼룸", icon: "ship" },
  { href: "/#now", label: "비전", icon: "news" },
  { href: "/yacht", label: "전기 관광선", icon: "yacht" },
] as const;

// 전기 레저관광선 구성안(/yacht). 12-08 방향 전환: 개인 요트 주문제작 → 제주 전기추진선박 특구(후보 과제)의
// 실증 선박 '레저관광선'에 대비한 구성안. 개인 요트는 특구 특례 대상이 아니고(특례는 특구사업자의 실증에만),
// 고급선박 중과세 · 계류 자리 부족이 그대로라 뺐어요. 조사 메모: docs/research/yacht-direction.md
// 12-08 현업 재검토: 트윈쉽스는 배를 파는 쪽이 아니라 설계 · 감리를 맡는 쪽 → "구성안"에서 "설계 기본안"으로.
export const YACHT = {
  title: "전기 레저관광선 설계 기본안",
  description: "제주 전기추진선박 특구(후보 과제)의 실증 선박 '레저관광선'을 선박 설계 회사의 눈으로 그려 본 학습용 기본안이에요.",
  eyebrow: "JEJU E-LEISURE VESSEL → DESIGN BRIEF",
  headline: ["전기 레저 관광선,", "맞춤 설계 제작"],
  // 3D 옆 설계 선택 칸 머리말
  choiceTitle: "설계 옵션",
  // 근거 섹션: 왜 레저관광선인가. 링크는 lib/yacht.ts YACHT_BASIS
  basisEyebrow: "WHY THIS VESSEL",
  basisTitle: "왜 레저관광선인가",
  // 좁은 화면에서 배치도 위에 띄우는 안내(도면은 글자가 읽히도록 줄이지 않고 옆으로 밀어 봄)
  planSwipe: "도면은 옆으로 밀어 끝까지 볼 수 있어요 →",
  // 설계 단계 섹션(lib/yacht.ts DESIGN_STAGES)
  stagesEyebrow: "DESIGN STAGES",
  stagesTitle: "설계는 이렇게 진행돼요",
  // 설계 의뢰 메모 섹션(lib/yachtSpec.ts)
  briefEyebrow: "DESIGN BRIEF",
  briefTitle: "설계 의뢰 메모",
  ctaEyebrow: "TWINSHIPS → CONTACT",
  ctaTitle: ["레저관광선 설계,", "트윈쉽스와 함께하세요."],
};

// 오른쪽 아래 챗봇 대화창 문구
export const CHAT = {
  title: "배 설계 도우미",
  button: "배에 대해 물어보기",
  greeting: "쇼룸의 배 다섯 척과 개념 도면에 대해 물어보세요. 서버의 배 자료와 도면 용어집을 찾아보고 답해요.",
  // 답 아래에 늘 보이는 안내(AI 답을 실제 설계 판단으로 오해하지 않게)
  caution: "학습용 · 개념 모형 기준, 실제 설계 · 법규 판정 아님. AI 답은 틀릴 수 있어요.",
};
