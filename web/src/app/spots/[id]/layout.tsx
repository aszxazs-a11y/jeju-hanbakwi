import type { Metadata } from "next";
import { notFound } from "next/navigation";

// 화면 파일(page.tsx)이 "use client" 라서, 제목·설명은 이 layout 에서 지정합니다.
export const metadata: Metadata = {
  title: "관광지 상세",
  robots: { index: false, follow: false },
  description: "제주 관광지의 사진, 소개, 위치를 확인하세요.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  // 강사 샘플("제주 한 바퀴") 화면입니다. 수업 기록으로 남겨 두되, 배포한 사이트에서는 열리지 않게 합니다(내 컴퓨터 개발 서버에서만).
  if (process.env.NODE_ENV === "production") notFound();
  return children;
}
