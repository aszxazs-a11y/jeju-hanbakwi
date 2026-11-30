import SearchBar from "@/components/SearchBar";
import SpotCard from "@/components/SpotCard";
import ThemeChips from "@/components/ThemeChips";
import { BRAND } from "@/lib/brand";
import { SAMPLE_SPOTS } from "@/lib/sample-spots";

// 첫 화면(/). 화면은 조립만 하고, 문구는 brand.ts · 색은 globals.css · 관광지는 임시 데이터에서 가져옵니다.
export default function Home() {
  const spots = SAMPLE_SPOTS;

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-4 py-10 sm:py-16">
      <header className="flex items-center gap-2">
        <span className="h-3 w-3 rounded-pill bg-primary" aria-hidden />
        <span className="text-lg font-bold text-ink">{BRAND.name}</span>
        <span className="text-sm text-muted">· {BRAND.tagline}</span>
      </header>

      <section className="flex flex-col gap-3">
        <h1 className="text-3xl font-bold text-ink sm:text-4xl">{BRAND.greeting}</h1>
        <p className="text-muted">{BRAND.intro}</p>
      </section>

      <div className="max-w-3xl">
        <SearchBar />
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-base font-semibold text-ink">{BRAND.themesTitle}</h2>
        <ThemeChips />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-base font-semibold text-ink">{BRAND.recommendTitle}</h2>
        {spots.length === 0 ? (
          <p className="rounded-card border border-line bg-surface p-6 text-center text-muted">{BRAND.emptySpots}</p>
        ) : (
          <div className="no-scrollbar -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2">
            {spots.map((spot) => (
              <SpotCard key={spot.id} spot={spot} className="w-64 shrink-0 snap-start" />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
