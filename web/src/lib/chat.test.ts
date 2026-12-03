import { describe, expect, it } from "vitest";
import {
  buildMessages,
  CHAT_MAX_LEN,
  CHAT_MAX_TURNS,
  chatErrorText,
  cleanQuestion,
  plainText,
  suggestions,
  toolLabel,
  type ChatLine,
} from "./chat";
import { isNavActive } from "./nav";

describe("챗봇(배 설계 도우미)", () => {
  it("새 질문을 붙이고, 부른 도구 같은 화면용 정보는 빼서 보낸다", () => {
    const history: ChatLine[] = [
      { role: "user", text: "안녕" },
      { role: "model", text: "안녕하세요", tools: [{ name: "list_vessels", args: {} }] },
    ];
    expect(buildMessages(history, "GM이 뭐야?")).toEqual([
      { role: "user", text: "안녕" },
      { role: "model", text: "안녕하세요" },
      { role: "user", text: "GM이 뭐야?" },
    ]);
  });

  it("대화가 길면 오래된 것부터 잘라 20개 안, 늘 사람 질문으로 시작", () => {
    const history: ChatLine[] = Array.from({ length: 30 }, (_, i) => ({ role: i % 2 ? "model" : "user", text: `${i}` }));
    const out = buildMessages(history, "마지막");
    expect(out.length).toBeLessThanOrEqual(CHAT_MAX_TURNS);
    expect(out[0].role).toBe("user");
    expect(out.at(-1)).toEqual({ role: "user", text: "마지막" });
  });

  it("빈 질문 · 너무 긴 질문은 보내지 않는다", () => {
    expect(cleanQuestion("  배 길이?  ")).toBe("배 길이?");
    expect(cleanQuestion("   ")).toBeNull();
    expect(cleanQuestion("가".repeat(CHAT_MAX_LEN + 1))).toBeNull();
  });

  it("서버 상태마다 알맞은 오류 문구", () => {
    expect(chatErrorText(0, "")).toContain("서버에 연결할 수 없어요");
    expect(chatErrorText(503, "x")).toContain("Gemini 키");
    expect(chatErrorText(502, "Gemini 사용량 한도를 넘었어요.")).toBe("Gemini 사용량 한도를 넘었어요.");
    expect(chatErrorText(422, "")).toContain("500자");
  });

  it("도구 이름표: 배 이름표는 배 이름으로", () => {
    const name = (s: string) => (s === "wind_ctv" ? "해상풍력 인력이송선" : undefined);
    expect(toolLabel({ name: "get_vessel", args: { slug: "wind_ctv" } }, name)).toBe("배 자료 확인 · 해상풍력 인력이송선");
    expect(toolLabel({ name: "get_vessel", args: { slug: "nope" } }, name)).toBe("배 자료 확인 · nope");
    expect(toolLabel({ name: "explain_term", args: { term: "GM" } }, name)).toBe("도면 용어집 · GM");
  });

  it("답의 마크다운 표시는 걷어 낸다", () => {
    expect(plainText("## 답\n**GM** 은 높이예요.")).toBe("답\nGM 은 높이예요.");
  });

  it("추천 질문: 고른 배가 있으면 '이 배'", () => {
    expect(suggestions("해상풍력 인력이송선")[0]).toContain("이 배");
    expect(suggestions()[0]).toBe("해녀작업지원선은 어떤 일을 해?");
  });
});

describe("메뉴 선택 표시", () => {
  it("홈은 # 으로 고르고, 다른 주소에서는 홈 메뉴를 고르지 않는다", () => {
    expect(isNavActive("/", "", "/#showroom", true)).toBe(true);
    expect(isNavActive("/", "#now", "/#now", false)).toBe(true);
    expect(isNavActive("/", "#now", "/#showroom", true)).toBe(false);
    expect(isNavActive("/lab", "", "/lab", false)).toBe(true);
    expect(isNavActive("/lab", "", "/#showroom", true)).toBe(false);
    expect(isNavActive("/", "", "/lab", false)).toBe(false);
  });
});
