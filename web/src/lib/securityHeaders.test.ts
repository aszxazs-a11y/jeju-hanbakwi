import { describe, expect, it } from "vitest";
import { contentSecurityPolicy, originOf, safeHref, securityHeaders } from "./securityHeaders";

describe("contentSecurityPolicy", () => {
  const csp = contentSecurityPolicy("https://api.example.vercel.app/", false);

  it("연결은 우리 사이트와 서버 주소로만", () => {
    expect(csp).toContain("connect-src 'self' blob: data: https://api.example.vercel.app");
    expect(csp).toContain("default-src 'self'");
  });

  it("남의 사이트가 틀에 넣지 못하게, 단 앱이 띄우는 /embed 는 예외", () => {
    expect(csp).toContain("frame-ancestors 'self'");
    expect(contentSecurityPolicy(undefined, true)).toContain("frame-ancestors *");
  });

  it("플러그인 · base 바꿔치기 · 남의 주소로 폼 보내기를 막는다", () => {
    for (const rule of ["object-src 'none'", "base-uri 'self'", "form-action 'self'"]) expect(csp).toContain(rule);
  });

  it("서버 주소가 없거나 틀려도 깨지지 않는다", () => {
    expect(contentSecurityPolicy("not a url", false)).toContain("connect-src 'self' blob: data:;");
    expect(originOf(undefined)).toBe("");
  });
});

describe("securityHeaders", () => {
  it("기본 머리글을 붙이고, 틀 금지는 /embed 가 아닐 때만", () => {
    const keys = (embed: boolean) => securityHeaders(undefined, embed).map((h) => h.key);
    expect(keys(false)).toEqual(["Content-Security-Policy", "X-Content-Type-Options", "Referrer-Policy", "Permissions-Policy", "X-Frame-Options"]);
    expect(keys(true)).not.toContain("X-Frame-Options");
  });
});

describe("safeHref", () => {
  it("https 주소만 링크로 쓴다", () => {
    expect(safeHref("https://www.twinships.co.kr/")).toBe("https://www.twinships.co.kr/");
  });

  it("javascript: · http · 틀린 주소 · 빈 값은 버린다", () => {
    for (const bad of ["javascript:alert(1)", "http://example.com", "data:text/html,x", "//example.com", "", null, undefined]) {
      expect(safeHref(bad)).toBeNull();
    }
  });
});
