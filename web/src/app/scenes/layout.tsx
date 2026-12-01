import type { Metadata } from "next";

// 화면 파일(page.tsx)이 "use client" 라서, 제목·설명은 이 layout 에서 지정합니다.
export const metadata: Metadata = {
  title: "바다 장면",
  description: "제주 마을 앞바다 20곳에 놓은 특수선 장면을 배 종류와 마을 이름으로 찾아보세요.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
