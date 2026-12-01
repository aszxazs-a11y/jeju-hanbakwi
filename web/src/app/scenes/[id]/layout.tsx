import type { Metadata } from "next";

// 화면 파일(page.tsx)이 "use client" 라서, 제목·설명은 이 layout 에서 지정합니다.
export const metadata: Metadata = {
  title: "장면 상세",
  description: "제주 마을 앞바다에 놓은 특수선 장면과 그 배가 하는 일을 확인하세요.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
