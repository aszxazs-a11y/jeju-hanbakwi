import { describe, expect, it } from "vitest";
import { CONSENT_ITEMS, CONSENT_VERSION, makeConsent, parseConsent, POLICY_SECTIONS } from "./privacy";

describe("동의 기록", () => {
  it("만든 기록을 그대로 다시 읽는다", () => {
    const rec = makeConsent(new Date("2026-12-04T01:02:03Z"));
    expect(rec).toEqual({ version: CONSENT_VERSION, agreedAt: "2026-12-04T01:02:03.000Z" });
    expect(parseConsent(JSON.stringify(rec))).toEqual(rec);
  });

  it("없음 · 깨진 글 · 옛 버전 · 모양이 틀리면 동의 안 한 것(null)", () => {
    expect(parseConsent(null)).toBeNull();
    expect(parseConsent("")).toBeNull();
    expect(parseConsent("{깨짐")).toBeNull();
    expect(parseConsent(JSON.stringify({ version: "2000-01-01", agreedAt: "x" }))).toBeNull();
    expect(parseConsent(JSON.stringify({ version: CONSENT_VERSION }))).toBeNull();
  });
});

describe("동의서 · 처리방침 글", () => {
  it("동의서에 법이 요구하는 네 가지(항목 · 목적 · 기간 · 거부 권리)와 국외 이전이 있다", () => {
    const labels = CONSENT_ITEMS.map((i) => i.label);
    expect(labels).toEqual(["수집 항목", "이용 목적", "보관 기간", "국외 이전", "거부할 권리"]);
  });

  it("처리방침은 1~9번 순서이고 Gemini(국외 이전)와 시행일을 적는다", () => {
    expect(POLICY_SECTIONS.map((s) => s.title.split(".")[0])).toEqual(["1", "2", "3", "4", "5", "6", "7", "8", "9"]);
    const all = POLICY_SECTIONS.flatMap((s) => s.body).join(" ");
    expect(all).toContain("Gemini");
    expect(all).toContain(CONSENT_VERSION);
  });
});
