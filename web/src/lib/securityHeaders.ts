// 웹 응답에 붙이는 보안 머리글(OWASP 점검 12-07, docs/security.md). next.config.ts 가 읽습니다.
// - CSP: 스크립트 · 글꼴 · 연결을 우리 사이트와 꼭 필요한 곳으로만 좁힙니다(남의 스크립트가 끼어들어도 못 불러오게).
// - 틀(iframe)에 넣기: 관리자 화면 같은 곳을 남의 사이트가 틀에 넣어 속여 누르게 하는 것(클릭재킹)을 막습니다.
//   /embed/… 는 앱(Flutter 웹)이 틀로 띄우는 화면이라 예외로 열어 둡니다.

export type Header = { key: string; value: string };

/** 주소에서 출처(https://host)만. 틀리면 빈 글 */
export function originOf(url: string | undefined): string {
  try {
    return url ? new URL(url).origin : "";
  } catch {
    return "";
  }
}

/**
 * 내용 보안 정책(CSP). apiUrl = 서버 주소(연결을 허락할 곳), embed = 앱이 틀로 띄우는 화면인지.
 * 'unsafe-inline' 스크립트는 Next.js 가 화면을 시작할 때 넣는 짧은 코드 때문에 남겨 둡니다(남의 주소의 스크립트는 여전히 막힘).
 * 'wasm-unsafe-eval' · blob: 은 3D 모형 압축 풀기(Draco) 용.
 */
export function contentSecurityPolicy(apiUrl: string | undefined, embed: boolean): string {
  const api = originOf(apiUrl);
  return [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob:",
    "worker-src 'self' blob:",
    "style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net",
    "font-src 'self' data: https://cdn.jsdelivr.net",
    "img-src 'self' data: blob: https:",
    `connect-src 'self' blob: data:${api ? ` ${api}` : ""}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    `frame-ancestors ${embed ? "*" : "'self'"}`,
  ].join("; ");
}

/** 모든 화면에 붙이는 머리글 */
export function securityHeaders(apiUrl: string | undefined, embed: boolean): Header[] {
  return [
    { key: "Content-Security-Policy", value: contentSecurityPolicy(apiUrl, embed) },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
    // 틀 금지는 예전 브라우저용으로 한 번 더(요즘 브라우저는 위의 frame-ancestors 를 봄). /embed 에는 붙이지 않음
    ...(embed ? [] : [{ key: "X-Frame-Options", value: "SAMEORIGIN" }]),
  ];
}

/**
 * 링크로 써도 되는 주소인지: https 만. DB 에서 온 주소를 그대로 href 에 넣으면
 * `javascript:` 같은 주소가 섞였을 때 누르는 순간 코드가 실행됩니다(서버도 저장할 때 검사하지만 화면에서 한 번 더).
 */
export function safeHref(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    return new URL(url).protocol === "https:" ? url : null;
  } catch {
    return null;
  }
}
