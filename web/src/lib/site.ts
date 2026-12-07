// 사이트 주소 · 검색 로봇 규칙을 정하는 순수 함수(화면 없이 테스트). layout.tsx · robots.ts · sitemap.ts 가 씁니다.

/**
 * 이 사이트의 대표 주소. 공유 미리보기(OG) 그림 주소 · sitemap 에 절대 주소가 필요합니다.
 * NEXT_PUBLIC_SITE_URL 을 넣었으면 그 값, 없으면 Vercel 이 알려 주는 운영 주소, 그것도 없으면(내 컴퓨터) localhost.
 */
export function siteUrl(env: Record<string, string | undefined> = process.env): string {
  const raw = env.NEXT_PUBLIC_SITE_URL || (env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");
  return raw.replace(/\/+$/, "");
}

/** 검색에 내보낼 화면(공개 화면만) */
export const PUBLIC_PATHS = ["/", "/yacht", "/privacy"];
/** 검색에 내보내지 않을 화면: 관리자 · 앱이 틀로 띄우는 화면 · 수업 샘플 */
export const HIDDEN_PATHS = ["/admin", "/embed/", "/explore", "/spots/"];

/** 소식 구역 제목의 연도 범위: ["2025","2026"] → "2025 → 2026", 한 해뿐이면 "2026", 없으면 "" */
export function yearRange(years: string[]): string {
  const sorted = [...new Set(years)].filter((y) => /^\d{4}$/.test(y)).sort();
  if (sorted.length === 0) return "";
  return sorted.length === 1 ? sorted[0] : `${sorted[0]} → ${sorted[sorted.length - 1]}`;
}
