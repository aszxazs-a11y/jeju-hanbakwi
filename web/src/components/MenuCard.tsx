import { Soup } from "lucide-react";
import { sourceBadge } from "@/lib/format";
import type { MenuEntry } from "@/lib/types";

// 메뉴 사전 한 건. 구글맵에 올릴 영어 이름과 설명, 제주말 풀이, 출처 확인 여부를 함께 보여 줍니다.
export default function MenuCard({ entry, className = "" }: { entry: MenuEntry; className?: string }) {
  const badge = sourceBadge(entry);

  return (
    <article className={`flex flex-col gap-3 rounded-card border border-line bg-surface p-5 ${className}`}>
      <div className="flex items-start justify-between gap-2">
        <span className="flex h-10 w-10 items-center justify-center rounded-pill bg-secondary/10 text-secondary">
          <Soup className="h-5 w-5" aria-hidden />
        </span>
        <span
          className={`rounded-pill px-2.5 py-1 text-xs font-semibold ${
            badge.tone === "ok" ? "bg-secondary/10 text-secondary" : "bg-primary/10 text-primary-dark"
          }`}
        >
          {badge.label}
        </span>
      </div>

      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-bold text-ink">{entry.name_ko}</h3>
        <p className="text-sm font-semibold text-secondary" lang="en">
          {entry.name_en}
        </p>
      </div>

      <p className="text-sm text-ink" lang="en">
        {entry.description_en}
      </p>

      {entry.jeju_word && <p className="mt-auto text-sm text-muted">제주말 · {entry.jeju_word}</p>}
    </article>
  );
}
