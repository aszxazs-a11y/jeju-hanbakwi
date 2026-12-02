// 쇼룸에서 고른 배의 설명 패널: 이름 · 하는 일 → 바로 보이는 개념 도면(일반배치도) → 내부 구조 · 도면 크게 · 홈페이지
import { Box, ExternalLink, Maximize2, ScanEye } from "lucide-react";
import { BlueprintView } from "@/components/BlueprintView";
import { DRAWING_SHEETS } from "@/lib/blueprint";
import { btnGhostDark, btnPrimary, eyebrowDark } from "@/components/ui";
import type { ShowroomMode } from "@/components/Showroom";
import { formatAssumedSize } from "@/lib/scenes";
import type { Vessel } from "@/lib/types";

type Props = {
  vessel: Vessel;
  mode: ShowroomMode;
  onModeChange: (mode: ShowroomMode) => void;
  onOpenBlueprint: () => void;
  className?: string;
};

export function ShowroomPanel({ vessel, mode, onModeChange, onOpenBlueprint, className = "" }: Props) {
  const size = formatAssumedSize(vessel);
  const inside = mode === "inside";
  return (
    <aside
      aria-label={`${vessel.name} 설명`}
      className={`space-y-3 rounded-card border border-white/12 bg-night/85 p-4 text-mist backdrop-blur ${className}`}
    >
      <div>
        <p className={eyebrowDark}>CONCEPT · 학습용</p>
        <h2 className="mt-2 text-xl font-bold tracking-[-0.03em]">{vessel.name}</h2>
        <p className="mt-1 text-sm leading-relaxed text-mist/70">{vessel.role}</p>
      </div>

      {/* 도면(1번 시트)을 바로 보여 줍니다. 누르면 도면 세트 전체가 펼쳐짐 */}
      <button
        type="button"
        onClick={onOpenBlueprint}
        className="group relative block w-full overflow-hidden rounded-card text-left"
        aria-label={`${vessel.name} 도면 ${DRAWING_SHEETS.length}장 펼쳐 보기`}
      >
        <BlueprintView vessel={vessel} compact className="h-44 w-full" />
        <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-pill border border-white/30 bg-night/60 px-2 py-1 font-mono text-[10px] tracking-[0.08em] text-mist opacity-80 group-hover:border-primary group-hover:text-primary group-hover:opacity-100">
          <Maximize2 size={12} aria-hidden="true" />
          도면 {DRAWING_SHEETS.length}장 펼치기
        </span>
      </button>
      {size && <p className="font-mono text-[11px] tracking-[0.06em] text-mist/60">개념 치수 · {size}</p>}

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => onModeChange(inside ? "outside" : "inside")} className={btnPrimary}>
          {inside ? <Box size={16} aria-hidden="true" /> : <ScanEye size={16} aria-hidden="true" />}
          {inside ? "외관 보기" : "내부 구조 보기"}
        </button>
        {vessel.source_url && (
          <a href={vessel.source_url} target="_blank" rel="noreferrer" className={btnGhostDark}>
            <ExternalLink size={16} aria-hidden="true" />
            트윈쉽스
          </a>
        )}
      </div>
    </aside>
  );
}
