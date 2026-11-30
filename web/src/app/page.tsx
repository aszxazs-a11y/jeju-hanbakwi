import FlowSteps from "@/components/FlowSteps";
import MenuCard from "@/components/MenuCard";
import SearchBar from "@/components/SearchBar";
import { BRAND } from "@/lib/brand";
import { SAMPLE_MENUS } from "@/lib/sample-menus";

// 첫 화면(/). 화면은 조립만 하고, 문구는 brand.ts · 색은 globals.css · 메뉴는 임시 사전에서 가져옵니다.
export default function Home() {
  const menus = SAMPLE_MENUS;

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-4 py-10 sm:py-16">
      <header className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="h-3 w-3 rounded-pill bg-primary" aria-hidden />
        <span className="text-lg font-bold text-ink">{BRAND.name}</span>
        <span className="text-sm text-muted">· {BRAND.tagline}</span>
      </header>

      <section className="flex flex-col gap-3">
        <h1 className="text-3xl font-bold text-ink sm:text-4xl">{BRAND.greeting}</h1>
        <p className="text-muted">{BRAND.intro}</p>
        <p className="text-sm text-muted">만든 사람: {BRAND.author}</p>
      </section>

      <div className="max-w-3xl">
        <SearchBar />
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-base font-semibold text-ink">{BRAND.flowTitle}</h2>
        <FlowSteps />
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="text-base font-semibold text-ink">{BRAND.menuTitle}</h2>
          <p className="text-sm text-muted">{BRAND.menuNote}</p>
        </div>
        {menus.length === 0 ? (
          <p className="rounded-card border border-line bg-surface p-6 text-center text-muted">{BRAND.emptyMenus}</p>
        ) : (
          <div className="no-scrollbar -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2">
            {menus.map((entry) => (
              <MenuCard key={entry.id} entry={entry} className="w-72 shrink-0 snap-start" />
            ))}
          </div>
        )}
      </section>

      <footer className="mt-auto border-t border-line pt-4 text-xs text-muted">{BRAND.learningNote}</footer>
    </main>
  );
}
