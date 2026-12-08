"use client";

// 넓은 화면: 위쪽 메뉴 / 768px 미만: 아래쪽 탭 3개. 메뉴는 홈 안의 섹션(#showroom, #now)과 전기 레저관광선 구성안(/yacht)로 이동합니다. 챗봇은 ChatWidget(오른쪽 아래).
// 어두운 남청 바탕 + 서비스 이름 옆 작은 고정폭 부제, 메뉴는 토글 알약(선택된 칸만 청록)
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { Newspaper, Ship, ShipWheel, type LucideIcon } from "lucide-react";
import { BRAND, NAV_ITEMS } from "@/lib/brand";
import { isNavActive } from "@/lib/nav";

const ICONS: Record<(typeof NAV_ITEMS)[number]["icon"], LucideIcon> = {
  ship: Ship,
  news: Newspaper,
  yacht: ShipWheel, // 전기 관광선(12-08: 돛단배 → 조타륜 — 돛 없는 전기 관광선이라)
};

// 주소 끝의 #섹션 이름을 읽습니다(#now 로 가면 그 메뉴가 선택됨). 서버에서 그릴 때는 비어 있음.
const subscribeHash = (on: () => void) => {
  window.addEventListener("hashchange", on);
  return () => window.removeEventListener("hashchange", on);
};
const useHash = () => useSyncExternalStore(subscribeHash, () => window.location.hash, () => "");

export function Header() {
  const hash = useHash();
  const pathname = usePathname();

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-white/10 bg-night/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <Link href="/" className="flex items-baseline gap-2">
            <span className="text-base font-bold tracking-[-0.02em] text-mist">{BRAND.name}</span>
            <span className="hidden font-mono text-[9px] tracking-[0.16em] text-primary sm:inline">{BRAND.subtitle}</span>
          </Link>
          {/* 넓은 화면에서만 보이는 상단 메뉴: 테두리 안에 칸이 붙어 있는 토글 */}
          <nav aria-label="주요 메뉴" className="hidden rounded-pill border border-white/25 p-0.5 md:flex">
            {NAV_ITEMS.map((item) => {
              const active = isNavActive(pathname, hash, item.href, item === NAV_ITEMS[0]);
              return (
                <a
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-pill px-4 py-1.5 text-xs font-semibold transition-colors ${
                    active ? "bg-primary text-night" : "text-mist/80 hover:text-primary"
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>
        </div>
      </header>

      {/* 좁은 화면에서만 보이는 하단 탭 */}
      <nav
        aria-label="하단 메뉴"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-3 border-t border-white/10 bg-night md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = ICONS[item.icon];
          const active = isNavActive(pathname, hash, item.href, item === NAV_ITEMS[0]);
          return (
            <a
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex flex-col items-center gap-0.5 py-2 text-xs font-semibold ${
                active ? "text-primary" : "text-mist/60"
              }`}
            >
              <Icon size={22} aria-hidden="true" />
              {item.label}
            </a>
          );
        })}
      </nav>
    </>
  );
}
