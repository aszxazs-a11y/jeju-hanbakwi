// 개인정보 처리방침 · 챗봇 수집 · 이용 동의서의 글과, 동의 기록을 다루는 순수 함수.
// 우리 서비스는 회원 가입이 없고, 개인정보가 오가는 곳은 챗봇(질문 → 서버 → Google Gemini)뿐입니다.
// 그래서 챗봇을 처음 열 때 동의를 받습니다. 회원 가입을 더하면 같은 글을 가입 화면에서 씁니다.
// 앱(app/lib/privacy.dart)과 문서(docs/privacy.md)도 같은 내용이니, 고칠 때 함께 고칩니다.

/** 글을 고치면 날짜를 바꿉니다. 날짜가 바뀌면 예전 동의는 무효 → 다시 동의를 받습니다. */
export const CONSENT_VERSION = "2026-12-07";
export const CONSENT_STORAGE_KEY = "chat-consent";

/** 이 기기에 남기는 동의 기록 */
export type ConsentRecord = { version: string; agreedAt: string };

export function makeConsent(now: Date): ConsentRecord {
  return { version: CONSENT_VERSION, agreedAt: now.toISOString() };
}

/** 저장된 글 → 지금 버전에 동의한 기록이면 그 기록, 아니면(없음 · 깨짐 · 옛 버전) null */
export function parseConsent(raw: string | null): ConsentRecord | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Partial<ConsentRecord>;
    if (v.version !== CONSENT_VERSION || typeof v.agreedAt !== "string") return null;
    return { version: v.version, agreedAt: v.agreedAt };
  } catch {
    return null;
  }
}

/** 동의서 표: 무엇을 · 왜 · 얼마나 · 어디로. 동의 창과 처리방침 페이지가 함께 씁니다. */
export const CONSENT_ITEMS: { label: string; value: string }[] = [
  { label: "수집 항목", value: "챗봇에 적은 질문 내용, 접속 IP 주소" },
  { label: "이용 목적", value: "질문에 답하기(배 자료 · 도면 용어 찾기), 지나친 사용 막기(사용량 제한)" },
  {
    label: "보관 기간",
    value: "질문은 저장하지 않고 답을 만들면 끝. IP 주소는 되돌릴 수 없는 지문(해시)으로 바꿔 사용량을 세는 데만 쓰고 이틀 안에 지움",
  },
  {
    label: "국외 이전",
    value: "질문 내용 → Google LLC(미국, Gemini API)로 보내 답을 만듦. 무료 등급이라 Google 이 서비스 개선에 쓰거나 사람이 검토할 수 있음",
  },
  { label: "거부할 권리", value: "동의하지 않아도 쇼룸 · 3D · 도면은 모두 쓸 수 있어요. 챗봇만 쓸 수 없어요." },
];

/** 질문에 넣지 말라고 안내하는 것(무료 AI 로 넘어가므로) */
export const CONSENT_WARNING = "질문에 이름 · 전화번호 · 주소 같은 개인정보를 적지 마세요.";

export const PRIVACY_CONTACT = "https://github.com/aszxazs-a11y/jeju-hanbakwi/issues";

/** 처리방침 전문(/privacy 페이지). 법정 기재 항목 순서를 따릅니다. */
export const POLICY_SECTIONS: { title: string; body: string[] }[] = [
  {
    title: "1. 처리하는 개인정보",
    body: [
      "회원 가입이 없어 이름 · 연락처 · 계정 정보는 받지 않습니다.",
      "챗봇을 쓸 때만: 질문 내용, 접속 IP 주소(필수). 동의 여부와 동의한 때는 이 기기(브라우저 저장소 · 앱 저장소)에만 남습니다.",
      "서버와 웹을 올려 둔 Vercel 이 기본으로 남기는 접속 기록(IP 주소 · 브라우저 정보 · 접속 시각)이 있을 수 있습니다.",
      "관리자 화면에서 내용을 고칠 때만(관리자만 해당): 요청한 곳의 IP 주소를 변경 기록에 남깁니다(누가 바꿨는지 찾으려고).",
    ],
  },
  {
    title: "2. 처리 목적",
    body: ["챗봇 질문에 답하기(서버의 배 자료와 도면 용어집을 찾아 답을 만듦)", "한 사람이 너무 많이 쓰지 않도록 사용량 제한(1분 6번, 서버 전체 하루 200번)"],
  },
  {
    title: "3. 보유 기간과 파기",
    body: [
      "질문 내용: 우리 서버 · DB 에 저장하지 않습니다. 화면의 대화는 창을 새로 고치거나 앱을 닫으면 사라집니다.",
      "IP 주소: 그대로 저장하지 않습니다. 되돌릴 수 없는 지문(해시)으로 바꿔 사용량 셈 표에 1분 칸 · 하루 칸으로 세는 데만 쓰고, 이틀이 지나면 지웁니다.",
      "동의 기록: 이 기기에 남고, 동의를 거두면 바로 지웁니다.",
    ],
  },
  {
    title: "4. 국외 이전 · 처리 위탁",
    body: [
      "Google LLC(미국) — Gemini API: 질문 내용을 질문할 때마다 인터넷으로 보내 답을 만듭니다. 무료 등급이므로 Google 이 보낸 내용과 답을 서비스 개선에 쓰고 사람이 검토할 수 있으며, 보관 기간은 Google 정책을 따릅니다.",
      "Vercel Inc.(미국) — 서버 · 웹 호스팅: 요청이 지나가며 접속 기록이 남을 수 있습니다.",
      "Supabase — 배 자료 DB: 개인정보는 저장하지 않습니다.",
      "국외 이전을 원하지 않으면 챗봇 동의를 하지 않으면 됩니다. 나머지 기능은 그대로 쓸 수 있습니다.",
    ],
  },
  { title: "5. 제3자 제공", body: ["위 4번 외에 다른 곳에 개인정보를 주지 않습니다."] },
  {
    title: "6. 이용자의 권리",
    body: [
      "동의하지 않을 권리가 있고, 하지 않아도 챗봇 외 기능은 모두 쓸 수 있습니다.",
      "언제든 동의를 거둘 수 있습니다: 웹은 이 페이지 아래 '동의 철회' 버튼, 앱은 챗봇 창 위 ⓘ 버튼.",
      "서버가 질문을 저장하지 않으므로 우리가 따로 보여 드리거나 지울 기록은 없습니다.",
      "만 14세 미만은 보호자와 함께 이용해 주세요.",
    ],
  },
  {
    title: "7. 안전 조치",
    body: ["모든 통신은 HTTPS 로 암호화합니다.", "AI · DB 비밀 키는 서버에만 두고 화면 코드에 넣지 않습니다.", "사용량 제한으로 남용을 막습니다."],
  },
  {
    title: "8. 책임자와 문의",
    body: ["운영: 이한길(제주 부트캠프 학습 프로젝트, 개인)", `문의: GitHub 이슈 ${PRIVACY_CONTACT}`],
  },
  { title: "9. 시행일", body: [`이 방침은 ${CONSENT_VERSION} 부터 적용합니다. 바뀌면 이 페이지에 알리고 챗봇 동의를 다시 받습니다.`] },
];
