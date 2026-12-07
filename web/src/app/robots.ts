import type { MetadataRoute } from "next";
import { HIDDEN_PATHS, siteUrl } from "@/lib/site";

// 검색 로봇에게: 공개 화면은 봐도 되고, 관리자 · 앱용 화면 · 수업 샘플은 보지 말라고 알립니다(lib/site.ts).
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: HIDDEN_PATHS },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
