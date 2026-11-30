import { Search } from "lucide-react";
import { BRAND } from "@/lib/brand";

// 알약 모양 검색창. 오늘은 모양만 만들고, 가게 찾기·접수 화면으로 넘기는 일은 서버가 생긴 뒤 붙입니다.
export default function SearchBar() {
  return (
    <form
      role="search"
      className="flex w-full items-center gap-2 rounded-pill border border-line bg-surface py-2 pr-2 pl-5 shadow-sm"
    >
      <Search className="h-5 w-5 shrink-0 text-muted" aria-hidden />
      <input
        type="search"
        name="q"
        placeholder={BRAND.searchPlaceholder}
        aria-label={BRAND.searchPlaceholder}
        className="min-w-0 flex-1 bg-transparent py-2 text-ink outline-none placeholder:text-muted"
      />
      <button
        type="button"
        className="shrink-0 rounded-pill bg-primary px-5 py-2 font-semibold text-white hover:bg-primary-dark"
      >
        {BRAND.searchButton}
      </button>
    </form>
  );
}
