import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";
import { ChatWidget } from "@/components/ChatWidget";
import { Header } from "@/components/Header";
import { BRAND } from "@/lib/brand";
import { siteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: { default: `${BRAND.name} - ${BRAND.tagline}`, template: `%s | ${BRAND.name}` },
  description: BRAND.description,
  // 링크를 메신저 · SNS 에 붙였을 때 보이는 미리보기(제목 · 설명 · 그림). 그림은 public/og-image.jpg (쇼룸 첫 화면)
  metadataBase: new URL(siteUrl()),
  openGraph: {
    type: "website",
    locale: "ko_KR",
    siteName: BRAND.name,
    title: `${BRAND.name} - ${BRAND.tagline}`,
    description: BRAND.description,
    images: [{ url: "/og-image.jpg", width: 1200, height: 630, alt: `${BRAND.name} 첫 화면` }],
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#07171D" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <head>
        {/* Pretendard 글꼴. 불러오지 못하면 globals.css 의 시스템 글꼴로 대체됩니다. */}
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body className="min-h-screen antialiased">
        <Header />
        {/* 아래 pb-24 는 좁은 화면에서 하단 탭에 내용이 가리지 않게 하는 여백 */}
        <main className="mx-auto w-full max-w-6xl px-4 pb-6 pt-6">{children}</main>
        {/* 학습용 표시: 회사의 실제 설계 · 공식 안내로 오해하지 않도록 모든 화면에 둡니다 */}
        <footer className="mx-auto w-full max-w-6xl border-t border-line px-4 pb-24 pt-5 text-xs leading-relaxed text-muted md:pb-10">
          <p className="font-mono text-[10px] tracking-[0.14em] text-secondary">{BRAND.subtitle} · LEARNING PROJECT</p>
          <p className="mt-1">{BRAND.learningNote}</p>
          <p className="mt-2">
            <Link href="/privacy" className="font-semibold text-ink underline underline-offset-2">
              개인정보 처리방침
            </Link>
            {/* 넘겨받은 사람이 배 정보 · 소식 카드를 고치는 곳. 링크를 숨겨도 서버가 암호로 막으므로 그냥 둡니다 */}
            <span aria-hidden="true"> · </span>
            <Link href="/admin" className="underline underline-offset-2">
              관리자
            </Link>
          </p>
        </footer>
        {/* 오른쪽 아래 동그라미 챗봇(배 설계 도우미) — 모든 화면에 */}
        <ChatWidget />
      </body>
    </html>
  );
}
