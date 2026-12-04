// 요트 꾸미기 창 오른쪽 고르기 칸: 기본 모형 → [배치 · 구성 | 색 · 마감] 두 탭.
// 배치 · 구성은 주문 제작 쌍동선에서 실제로 고르는 항목(위층 · 객실 · 주방 · 선미 · 에너지), 색 · 마감은 도장 · 쿠션 · 갑판 · 장면.
// 고른 값은 부모(/yacht 화면)가 들고 있고, 여기서는 보여 주고 바꾸라고 알리기만 합니다.
import { Check } from "lucide-react";
import { useState } from "react";
import {
  ACCENT_COLORS,
  CABIN_OPTIONS,
  CUSHION_COLORS,
  DECK_FINISHES,
  ENERGY_OPTIONS,
  GALLEY_OPTIONS,
  hasSlot,
  HULL_COLORS,
  isDisabled,
  sampleOf,
  SCENES,
  STERN_OPTIONS,
  UPPER_OPTIONS,
  YACHT_SAMPLES,
  type Swatch,
  type YachtChoice,
} from "@/lib/yacht";
import { layoutSummary } from "@/lib/yachtLayout";

type Props = { choice: YachtChoice; onChange: (next: Partial<YachtChoice>) => void };
type Option = { readonly id: string; readonly name: string; readonly hint?: string };

const groupTitle = "font-mono text-[11px] uppercase tracking-[0.14em] text-primary";

/** 알약 모양 고르기 버튼(어두운 바탕) */
const pill = (on: boolean) =>
  `rounded-pill border px-3.5 py-1.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-35 ${
    on ? "border-primary bg-primary text-night" : "border-white/25 text-mist/85 hover:border-primary hover:text-primary"
  }`;

/** 알약 버튼 묶음 + 고른 칸의 한 줄 설명 */
function Pills({ title, list, value, onPick, disabled }: { title: string; list: readonly Option[]; value: string; onPick: (id: string) => void; disabled?: (id: string) => boolean }) {
  const hint = list.find((o) => o.id === value)?.hint;
  return (
    <fieldset>
      <legend className={groupTitle}>{title}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {list.map((o) => (
          <button key={o.id} type="button" aria-pressed={value === o.id} disabled={disabled?.(o.id)} onClick={() => onPick(o.id)} className={pill(value === o.id)}>
            {o.name}
          </button>
        ))}
      </div>
      {hint && <p className="mt-1.5 text-xs leading-relaxed text-mist/65">{hint}</p>}
    </fieldset>
  );
}

function Swatches({ title, list, value, onPick, disabled }: { title: string; list: Swatch[]; value: string; onPick: (id: string) => void; disabled?: string }) {
  return (
    <fieldset>
      <legend className={groupTitle}>{title}</legend>
      {disabled ? (
        <p className="mt-2 text-xs text-mist/55">{disabled}</p>
      ) : (
        <div className="mt-2 flex flex-wrap gap-3">
          {list.map((s) => {
            const on = s.id === value;
            return (
              <button key={s.id} type="button" aria-pressed={on} onClick={() => onPick(s.id)} className="group flex w-16 flex-col items-center gap-1.5">
                <span
                  className={`flex h-10 w-10 items-center justify-center rounded-pill border-2 transition-colors ${on ? "border-primary" : "border-white/20 group-hover:border-white/60"}`}
                  style={{ background: `var(${s.token})` }}
                >
                  {on && <Check size={16} className="text-primary mix-blend-difference" aria-hidden="true" />}
                </span>
                <span className={`text-center text-[11px] leading-tight ${on ? "font-semibold text-mist" : "text-mist/65"}`}>{s.name}</span>
              </button>
            );
          })}
        </div>
      )}
    </fieldset>
  );
}

export function YachtOptions({ choice, onChange }: Props) {
  const sample = sampleOf(choice.sample);
  const [tab, setTab] = useState<"layout" | "finish">("layout");
  const set = <K extends keyof YachtChoice>(key: K) => (id: string) => onChange({ [key]: id } as Partial<YachtChoice>);

  return (
    <div className="space-y-5 rounded-card border border-white/10 bg-night-soft p-5">
      <fieldset>
        <legend className={groupTitle}>기본 모형</legend>
        <div className="mt-2 grid gap-2">
          {YACHT_SAMPLES.map((s) => {
            const on = s.slug === choice.sample;
            return (
              <button
                key={s.slug}
                type="button"
                aria-pressed={on}
                onClick={() => onChange({ sample: s.slug })}
                className={`rounded-card border px-3.5 py-3 text-left transition-colors ${on ? "border-primary bg-primary/10" : "border-white/15 hover:border-white/40"}`}
              >
                <span className="block text-sm font-bold text-mist">{s.name}</span>
                <span className="mt-0.5 block text-xs text-mist/65">
                  {s.kind} · 길이 {s.lengthM}m (가정)
                </span>
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-xs leading-relaxed text-mist/70">{sample.summary}</p>
      </fieldset>

      {/* 탭: 배치 · 구성 / 색 · 마감 */}
      <div role="tablist" aria-label="고르기 종류" className="grid grid-cols-2 border-b border-white/15">
        {(
          [
            ["layout", "배치 · 구성"],
            ["finish", "색 · 마감"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`-mb-px border-b-2 py-2 text-sm font-semibold transition-colors ${tab === id ? "border-primary text-mist" : "border-transparent text-mist/55 hover:text-mist"}`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "layout" ? (
        sample.layout ? (
          <div className="space-y-5">
            <p className="rounded-card bg-night/60 px-3 py-2 text-xs text-mist/80">
              지금 배치 · <span className="font-semibold text-primary">{layoutSummary(choice)}</span>
            </p>
            <Pills title="위층" list={UPPER_OPTIONS} value={choice.upper} onPick={set("upper")} />
            <Pills title="객실" list={CABIN_OPTIONS} value={choice.cabins} onPick={set("cabins")} />
            <Pills title="주방" list={GALLEY_OPTIONS} value={choice.galley} onPick={set("galley")} />
            <Pills title="선미" list={STERN_OPTIONS} value={choice.stern} onPick={set("stern")} />
            <Pills title="에너지" list={ENERGY_OPTIONS} value={choice.energy} onPick={set("energy")} disabled={(id) => isDisabled(choice, "energy", id)} />
            <p className="text-[11px] leading-relaxed text-mist/55">객실 · 주방 · 발전기를 고르면 3D 가 &lsquo;실내 배치&rsquo;로 바뀌어 선체 안 구역을 보여 줘요. 개념 배치이며 실제 설계가 아니에요.</p>
          </div>
        ) : (
          <p className="text-xs leading-relaxed text-mist/70">이 모형은 배치를 고를 수 없어요. 위층 · 객실 · 주방 · 선미 · 에너지는 쌍동선 샘플에서 골라 보세요.</p>
        )
      ) : (
        <div className="space-y-5">
          <Swatches title="선체색" list={HULL_COLORS} value={choice.hull} onPick={set("hull")} />
          <Swatches title="포인트 띠" list={ACCENT_COLORS} value={choice.accent} onPick={set("accent")} disabled={hasSlot(sample, "accent") ? undefined : "이 모형에는 포인트 띠가 없어요."} />
          <Swatches title="쿠션 · 선베드" list={CUSHION_COLORS} value={choice.cushion} onPick={set("cushion")} />
          <Pills title="갑판 바닥" list={DECK_FINISHES} value={choice.deck} onPick={set("deck")} />
          <Pills title="장면" list={SCENES} value={choice.scene} onPick={set("scene")} />
        </div>
      )}
    </div>
  );
}
