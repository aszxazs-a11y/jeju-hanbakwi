import type { MetadataRoute } from "next";
import { PUBLIC_PATHS, siteUrl } from "@/lib/site";

// 검색 로봇에게 알려 주는 공개 화면 목록(lib/site.ts).
export default function sitemap(): MetadataRoute.Sitemap {
  return PUBLIC_PATHS.map((path) => ({ url: `${siteUrl()}${path}`, changeFrequency: "weekly", priority: path === "/" ? 1 : 0.6 }));
}
