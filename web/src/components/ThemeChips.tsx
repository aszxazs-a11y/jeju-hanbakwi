import { THEMES } from "@/lib/brand";

// 테마 칩 줄. 휴대폰 폭에서는 줄바꿈 대신 옆으로 밀어 보게 합니다(overflow-x-auto).
export default function ThemeChips() {
  return (
    <ul className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
      {THEMES.map((theme, i) => (
        <li key={theme} className="shrink-0">
          <button
            type="button"
            className={
              i === 0
                ? "rounded-pill bg-primary px-4 py-2 text-sm font-medium text-white"
                : "rounded-pill border border-line bg-surface px-4 py-2 text-sm font-medium text-ink hover:border-primary"
            }
          >
            {theme}
          </button>
        </li>
      ))}
    </ul>
  );
}
