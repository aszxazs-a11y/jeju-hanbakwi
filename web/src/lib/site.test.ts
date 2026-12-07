import { describe, expect, it } from "vitest";
import { HIDDEN_PATHS, PUBLIC_PATHS, siteUrl, yearRange } from "./site";

describe("siteUrl", () => {
  it("직접 넣은 주소 → Vercel 운영 주소 → localhost 순서", () => {
    expect(siteUrl({ NEXT_PUBLIC_SITE_URL: "https://my.site/", VERCEL_PROJECT_PRODUCTION_URL: "x.vercel.app" })).toBe("https://my.site");
    expect(siteUrl({ VERCEL_PROJECT_PRODUCTION_URL: "x.vercel.app" })).toBe("https://x.vercel.app");
    expect(siteUrl({})).toBe("http://localhost:3000");
  });
});

describe("검색 로봇 규칙", () => {
  it("관리자 · 수업 샘플은 검색에 내보내지 않는다", () => {
    expect(HIDDEN_PATHS).toEqual(expect.arrayContaining(["/admin", "/explore"]));
    for (const p of PUBLIC_PATHS) expect(HIDDEN_PATHS.some((h) => p !== "/" && p.startsWith(h))).toBe(false);
  });
});

describe("yearRange", () => {
  it("가장 이른 해 → 가장 늦은 해", () => {
    expect(yearRange(["2026", "2025", "2026"])).toBe("2025 → 2026");
    expect(yearRange(["2025", "2027", "2026"])).toBe("2025 → 2027");
  });
  it("한 해뿐이면 그 해만, 없으면 빈 글", () => {
    expect(yearRange(["2027"])).toBe("2027");
    expect(yearRange([])).toBe("");
  });
});
