import type { Metadata } from "next";

// 관리자 화면은 검색 엔진에 나오지 않게 합니다. (막는 것은 서버의 관리자 암호입니다)
export const metadata: Metadata = {
  title: "관리자",
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
