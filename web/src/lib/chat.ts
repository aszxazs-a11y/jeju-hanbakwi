// 챗봇(배 설계 도우미)의 순수 계산: 서버(POST /chat)에 보낼 대화 만들기 · 오류 문구 · 도구 이름표 · 추천 질문.
// 화면 없이 테스트합니다(chat.test.ts). 주소 · 모양은 docs/api.md 의 POST /chat.

export type ChatRole = "user" | "model";
export type ToolUse = { name: string; args: Record<string, unknown> };
/** 화면에 쌓이는 대화 한 줄. 챗봇 답에는 부른 도구가 붙습니다. */
export type ChatLine = { role: ChatRole; text: string; tools?: ToolUse[] };
export type ChatReply = { reply: string; tools: ToolUse[]; model: string; elapsed_ms: number };

/** 서버 약속(docs/api.md): 한 메시지 500자, 대화 20개까지 */
export const CHAT_MAX_LEN = 500;
export const CHAT_MAX_TURNS = 20;

/**
 * 화면의 대화 + 새 질문 → 서버에 보낼 messages.
 * 오래된 것부터 잘라 20개 안으로, 맨 앞이 챗봇 말이면 빼서 늘 사람 질문으로 시작하게 합니다.
 */
export function buildMessages(history: ChatLine[], question: string) {
  const all = [...history, { role: "user" as const, text: question }].map(({ role, text }) => ({ role, text }));
  let recent = all.slice(-CHAT_MAX_TURNS);
  while (recent.length > 1 && recent[0].role === "model") recent = recent.slice(1);
  return recent;
}

/** 보낼 수 있는 질문인지: 앞뒤 빈칸을 빼고 1~500자 */
export function cleanQuestion(raw: string): string | null {
  const q = raw.trim();
  return q.length > 0 && q.length <= CHAT_MAX_LEN ? q : null;
}

/** 서버 오류 상태 → 화면 문구. (0 = 서버에 닿지 못함) */
export function chatErrorText(status: number, message: string) {
  if (status === 0) return "서버에 연결할 수 없어요. 서버(api)가 켜져 있는지 확인해 주세요.";
  if (status === 503) return "지금은 챗봇을 쓸 수 없어요. (서버에 Gemini 키가 설정되지 않았어요)";
  if (status === 422) return "질문 모양이 맞지 않아요. 500자 안으로 다시 적어 주세요.";
  if (status === 502) return message || "AI 가 지금 답하지 못했어요. 잠시 후 다시 시도해 주세요.";
  return message || "답을 받지 못했어요. 잠시 후 다시 시도해 주세요.";
}

/** 챗봇이 부른 도구 → 화면에 보여 줄 짧은 이름표("배 자료 확인 · 해상풍력 인력이송선") */
export function toolLabel(tool: ToolUse, vesselName: (slug: string) => string | undefined) {
  if (tool.name === "list_vessels") return "배 5척 목록 확인";
  if (tool.name === "get_vessel") {
    const slug = String(tool.args.slug ?? "");
    return `배 자료 확인 · ${vesselName(slug) ?? slug}`;
  }
  if (tool.name === "explain_term") return `도면 용어집 · ${String(tool.args.term ?? "")}`;
  return tool.name;
}

/** 처음 화면의 추천 질문. 고른 배가 있으면 "이 배" 질문으로 */
export function suggestions(vesselName?: string) {
  // 조사(은/는)가 이름 받침에 따라 달라서 문장째 고릅니다
  const [ship, shipTopic] = vesselName ? ["이 배", "이 배는"] : ["해녀작업지원선", "해녀작업지원선은"];
  return [`${shipTopic} 어떤 일을 해?`, `${ship} 가정 치수가 어떻게 돼?`, "GA 도면이 뭐야?", "흘수와 건현은 뭐가 달라?"];
}

/** 답의 마크다운 굵게(**…**) · 제목(#) 표시를 걷어 내고 글만 남깁니다(화면은 글로만 보여 줌) */
export function plainText(reply: string) {
  return reply.replace(/\*\*(.+?)\*\*/g, "$1").replace(/^#{1,6}\s+/gm, "").trim();
}
