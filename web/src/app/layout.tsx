import type { Metadata } from "next";
import { BRAND } from "@/lib/brand";
import "./globals.css";

// 탭 제목과 설명도 brand.ts 에서 가져와, 이름을 바꿀 때 한 곳만 고치게 합니다.
export const metadata: Metadata = {
  title: BRAND.name,
  description: BRAND.description,
};

// LayoutProps 는 빌드 뒤에야 만들어지는 타입이라, 처음 받은 PC 에서도 tsc 가 통과하도록 직접 적습니다.
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
