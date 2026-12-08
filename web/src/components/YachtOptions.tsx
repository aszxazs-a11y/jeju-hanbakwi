// 전기 레저관광선 설계 기본안 오른쪽 칸: 설계 옵션(충전 · 승하선 · 좌석 · 위층) 알약 버튼만.
// 12-08 정리: 배 소개 · 지금 배치 · 칸별 상세 설명은 화면이 어수선해 빼고, 번호와 칸 이름만 크게 둠.
// 설계를 크게 바꾸는 순서(충전 → 승하선 → 좌석 → 위층)는 번호로만 보여 줌.
// 좁은 화면: 3D 가 위에 붙어 있어 남은 높이에 네 칸이 다 들어오도록 여백 · 번호를 조금 줄임.
// 고른 값은 부모(/yacht 화면)가 들고 있고, 여기서는 보여 주고 바꾸라고 알리기만 합니다.
import { YACHT } from "@/lib/brand";
import { CHOICE_GROUPS, type YachtChoice } from "@/lib/yacht";

type Props = { choice: YachtChoice; onChange: (next: Partial<YachtChoice>) => void };
type Option = { readonly id: string; readonly name: string };

/** 알약 모양 고르기 버튼(어두운 바탕) */
const pill = (on: boolean) =>
  `rounded-pill border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
    on ? "border-primary bg-primary text-night" : "border-white/25 text-mist/85 hover:border-primary hover:text-primary"
  }`;

/** 번호 + 칸 이름 + 알약 버튼 묶음 */
function Pills({ no, title, list, value, onPick }: { no: number; title: string; list: readonly Option[]; value: string; onPick: (id: string) => void }) {
  return (
    <fieldset>
      <legend className="flex items-baseline gap-2">
        <span className="font-mono text-xl font-bold text-primary md:text-2xl">{no}</span>
        <span className="text-[15px] font-bold text-mist md:text-base">{title}</span>
      </legend>
      <div className="mt-1.5 flex flex-wrap gap-2 md:mt-2">
        {list.map((o) => (
          <button key={o.id} type="button" aria-pressed={value === o.id} onClick={() => onPick(o.id)} className={pill(value === o.id)}>
            {o.name}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function YachtOptions({ choice, onChange }: Props) {
  return (
    <div className="space-y-4 rounded-card border border-white/10 bg-night-soft p-4 md:space-y-5 md:p-5">
      <p className="text-sm font-bold text-mist">{YACHT.choiceTitle}</p>
      {CHOICE_GROUPS.map((g, i) => (
        <Pills key={g.key} no={i + 1} title={g.title} list={g.list} value={choice[g.key]} onPick={(id) => onChange({ [g.key]: id } as Partial<YachtChoice>)} />
      ))}
    </div>
  );
}
