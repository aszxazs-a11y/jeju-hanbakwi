"use client";

// 갑판별 평면도 시트(DECK PLANS): 지붕 · 주갑판(갑판 위 1.2m 단면) · 갑판 아래, 세 층을 같은 축척으로.
// 실제 GA 세트가 층마다 평면을 따로 그리는 방식을 따랐습니다. 선은 3D 모형을 높이별로 잘라 위에서 본 것. 계산은 lib/deckPlans.ts.
import { ACCENT, KeyList, LINE, SheetFrame, SIDE_W, Table, ViewTitle } from "@/components/sheetParts";
import { GaSym } from "@/components/GaSymbol";
import { PlanCanvas, useShipScene } from "@/components/PlanCanvas";
import { formatMm, frameStations, gridLayout, printScale, spreadMarks } from "@/lib/blueprint";
import { DECK_CUT, deckLevels, numberParts } from "@/lib/deckPlans";
import { countSymbols, SYMBOL_KINDS, symbolLevel } from "@/lib/gaSymbols";
import type { Vessel } from "@/lib/types";

export default function DeckPlans({ vessel, className = "" }: { vessel: Vessel; className?: string }) {
  const scene = useShipScene(vessel);
  if (scene === "failed") return <p className={`bg-blueprint p-4 text-sm text-blueprint-line ${className}`}>배 모형을 불러오지 못해 평면도를 그릴 수 없어요.</p>;
  if (!scene) {
    return (
      <div role="status" className={`flex items-center justify-center bg-blueprint text-xs text-blueprint-line/80 ${className}`}>
        배 모형을 불러오는 중이에요...
      </div>
    );
  }
  const size = scene.box.max.clone().sub(scene.box.min);
  const levels = deckLevels(scene.deckY);
  const parts = numberParts(scene.parts, scene.deckY);
  const hullL = vessel.assumed_length_m ?? size.x;
  const { frames, spacing } = frameStations(-hullL / 2, hullL / 2);
  const every = frames.length > 30 ? 5 : 2;
  const levelKo = { roof: "지붕", main: "주갑판", below: "갑판 아래" } as const;
  const symCounts = countSymbols(scene.symbols);

  return (
    <SheetFrame
      vessel={vessel}
      sheet="decks"
      className={className}
      ariaLabel={`${vessel.name} 개념 갑판별 평면도: 지붕 · 주갑판 · 갑판 아래`}
      notes={["주갑판 평면은 갑판 위 1.2m 에서 자른 단면", "번호는 오른쪽 목록 · 위층부터 선수 쪽 순", "치수 · 배치는 모두 가정"]}
      revisions={[
        ["A", "2026-12-02", "최초 작성(층별 평면 3)"],
        ["B", "2026-12-03", "GA 기호(문 · 사다리 · 해치 · 계선주 · 구명) 추가"],
      ]}
      side={
        <>
          <Table
            title="층 LEVELS · 높이는 BL 위"
            keyWidth={70}
            rows={[
              ["지붕 · 위", "자르지 않고 위에서"],
              ["주갑판", `갑판 위 ${formatMm(DECK_CUT)} 단면`],
              ["갑판 아래", "갑판 바로 아래 단면"],
              ["늑골 간격", `${formatMm(spacing)} mm`],
            ]}
          />
          <KeyList title="장비 · 구역 EQUIPMENT" items={parts.map((p) => [p.n, `${p.name} · ${levelKo[p.level]}`])} />
          {symCounts.size > 0 && (
            <KeyList
              title="기호 SYMBOLS"
              cols={2}
              items={[...symCounts.entries()].map(([k, n]) => [SYMBOL_KINDS[k].abbr, `${SYMBOL_KINDS[k].ko.replace(/\(.*\)/, "")} × ${n}`])}
            />
          )}
        </>
      }
      render={(w, h) => {
        const frame = 22;
        const area = { x: frame + 40, y: frame + 8, w: w - SIDE_W - frame * 2 - 70, h: h - frame * 2 - 30 };
        const { s, rects } = gridLayout(area, size.x, size.z, levels.length, 34, 34);
        return {
          scale: printScale(s, w),
          svg: (
            <g>
              {levels.map((lv, i) => {
                const r = rects[i];
                const px = (x: number) => r.x + (x - scene.box.min.x) * s;
                const pz = (z: number) => r.y + (z - scene.box.min.z) * s;
                return (
                  <g key={lv.id}>
                    <ViewTitle x={r.x} y={r.y} ko={lv.ko} en={lv.en} />
                    <line x1={px(scene.box.min.x) - 8} y1={pz(0)} x2={px(scene.box.max.x) + 8} y2={pz(0)} stroke={ACCENT} strokeOpacity="0.8" strokeDasharray="10 3 2 3" />
                    <text x={px(scene.box.min.x) - 10} y={pz(0) + 3} fill={ACCENT} fontSize="9" textAnchor="end">CL</text>
                    {/* 늑골 번호: 평면 아래 눈금 */}
                    {frames.map((f) => (
                      <g key={f.n}>
                        <line x1={px(f.x)} y1={r.y + r.h + 2} x2={px(f.x)} y2={r.y + r.h + (f.n % every === 0 ? 8 : 5)} stroke={LINE} strokeOpacity="0.7" />
                        {f.n % every === 0 && (
                          <text x={px(f.x)} y={r.y + r.h + 17} fill={LINE} fillOpacity="0.7" fontSize="8" textAnchor="middle">
                            {f.n === 0 ? "FR0" : f.n}
                          </text>
                        )}
                      </g>
                    ))}
                    {/* GA 기호(문 · 사다리 · 해치 · 계선주 · 구명환 · 구명뗏목) — 장비 번호보다 아래에 깔림 */}
                    {lv.id !== "below" &&
                      scene.symbols
                        .filter((sy) => symbolLevel(sy, scene.deckY) === lv.id)
                        .map((sy, j) => <GaSym key={j} sym={sy} px={px} pz={pz} s={s} />)}
                    {/* 이 층 장비 번호 */}
                    {(() => {
                      const here = parts.filter((p) => p.level === lv.id);
                      const at = spreadMarks(here.map((p) => ({ x: px(p.x), y: pz(p.z) })));
                      return here.map((p, j) => (
                        <g key={p.n}>
                          <circle cx={at[j].x} cy={at[j].y} r="7.5" fill="var(--color-blueprint)" stroke={ACCENT} strokeWidth="1.2" />
                          <text x={at[j].x} y={at[j].y + 3.2} fill={ACCENT} fontSize="9" fontWeight="700" textAnchor="middle">
                            {p.n}
                          </text>
                        </g>
                      ));
                    })()}
                  </g>
                );
              })}
            </g>
          ),
          // 모형 선(WebGL)은 번호 · 글자 아래에 깔고, 번호 원은 바탕색으로 채워 선 위에서도 읽히게
          under: <PlanCanvas scene={scene} w={w} h={h} views={levels.map((lv, i) => ({ rect: rects[i], cut: lv.cut }))} />,
        };
      }}
    />
  );
}
