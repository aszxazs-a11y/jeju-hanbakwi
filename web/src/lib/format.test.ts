import { describe, expect, it } from "vitest";
import { sourceBadge } from "./format";
import { SAMPLE_MENUS } from "./sample-menus";

describe("sourceBadge", () => {
  it("출처가 있으면 확인됨", () => {
    expect(sourceBadge({ source: "제주어사전" })).toEqual({ label: "출처 확인됨", tone: "ok" });
  });

  it("출처가 없거나 빈칸이면 확인 전", () => {
    expect(sourceBadge({ source: null }).tone).toBe("warn");
    expect(sourceBadge({ source: "   " }).tone).toBe("warn");
  });
});

describe("SAMPLE_MENUS", () => {
  it("id 가 겹치지 않는다", () => {
    const ids = SAMPLE_MENUS.map((m) => m.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("영어 이름은 뜻 번역이 아니라 소리 + 괄호 설명이다", () => {
    for (const m of SAMPLE_MENUS) {
      expect(m.name_en).toMatch(/^[A-Z][A-Za-z-]+ \(.+\)$/);
      expect(m.name_en).not.toMatch(/body soup/i);
    }
  });
});
