"use client";

// 탱크 · 구획 배치도 시트(TANK & COMPARTMENT PLAN): 내부 측면도 + 탱크 윗면 평면 + 구획 용적표.
// 실제 탱크 배치도처럼 수밀격벽 · 구획 번호 · 탱크류 빗금, 배터리 · 수소 위험 구역(빨간 점선)을 표시합니다.
// 선체는 선형 숫자로, 장비 위치는 3D 모형의 이름표 부품으로 그립니다. 계산은 lib/tankPlan.ts.
import { useMemo } from "react";
import { ACCENT, FIRE, KeyList, LINE, SheetFrame, SIDE_W, ViewTitle } from "@/components/sheetParts";
import { useShipScene } from "@/components/PlanCanvas";
import { frameStations, printScale } from "@/lib/blueprint";
import { deckY, keelY, sectionPoints, type HullParams } from "@/lib/hullForm";
import { scaleHull } from "@/lib/linesPlan";
import { HULLS } from "@/lib/shipModels";
import { tankPlan } from "@/lib/tankPlan";
import type { Vessel } from "@/lib/types";

const INNER = "var(--color-blueprint-inner)";

export default function TankPlan({ vessel, className = "" }: { vessel: Vessel; className?: string }) {
  const scene = useShipScene(vessel);
  const base = HULLS[vessel.slug as keyof typeof HULLS] as HullParams | undefined;
  const lengthM = vessel.assumed_length_m;
  const hull = useMemo(() => (base ? scaleHull(base, (lengthM ?? base.length) / base.length) : null), [base, lengthM]);
  const L = hull?.length ?? 1;
  const { frames, spacing } = frameStations(-L / 2, L / 2);
  const plan = useMemo(() => (hull && scene && scene !== "failed" ? tankPlan(hull, scene.parts, scene.deckY, spacing) : null), [hull, scene, spacing]);

  if (!hull || scene === "failed") return <p className={`bg-blueprint p-4 text-sm text-blueprint-line ${className}`}>이 배는 탱크 배치도를 그릴 수 없어요.</p>;
  if (!plan) {
    return (
      <div role="status" className={`flex items-center justify-center bg-blueprint text-xs text-blueprint-line/80 ${className}`}>
        배 모형을 불러오는 중이에요...
      </div>
    );
  }

  const sOf = (x: number) => x / L + 0.5;
  const keel = (x: number) => keelY(hull, sOf(x));
  const deck = (x: number) => deckY(hull, sOf(x));
  const gun = (x: number) => {
    const sec = sectionPoints(hull, sOf(x));
    return sec[sec.length - 1][0];
  };
  const centers = hull.spacing ? [-hull.spacing, hull.spacing] : [0];
  const half = Math.max(...Array.from({ length: 41 }, (_, i) => gun(-L / 2 + (L * i) / 40))) + (hull.spacing ?? 0);
  const yTop = Math.max(deck(L / 2), ...plan.zones.map((z) => z.max[1]));
  const yBot = -hull.draft;
  const xsOf = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
  const every = frames.length > 30 ? 5 : 2;

  return (
    <SheetFrame
      vessel={vessel}
      sheet="tanks"
      className={className}
      ariaLabel={`${vessel.name} 개념 탱크 · 구획 배치도`}
      notes={[
        "용적은 선체 모양으로 계산한 형상 용적(외판 · 구조 · 장비 부피 빼지 않음)",
        "위험 구역은 배터리 · 수소 · 연료전지 둘레 개념 표시(여유 0.5m 가정)",
        "물 위에 떠 있는 정지 자세로 그림",
      ]}
      revisions={[["A", "2026-12-02", "최초 작성(구획 · 용적 · 위험 구역)"]]}
      side={
        <>
          <div className="border border-blueprint-line/50">
            <p className="border-b border-blueprint-line/50 px-2 py-1 font-bold">구획 용적 CAPACITY · m³</p>
            <table className="w-full text-[10px] tabular-nums">
              <tbody>
                {plan.rooms.map((r, i) => (
                  <tr key={r.x0} className={`border-b border-blueprint-line/20 last:border-b-0 ${r.hazard ? "text-blueprint-fire" : ""}`}>
                    <td className="w-7 px-1.5 py-0.5 font-bold">C{i + 1}</td>
                    <td className="max-w-[110px] truncate py-0.5 pr-1">{r.name}</td>
                    <td className="whitespace-nowrap px-1 py-0.5 text-right opacity-75">
                      FR{r.fr[0]}–{r.fr[1]}
                    </td>
                    <td className="px-1.5 py-0.5 text-right">{r.volume.toFixed(2)}</td>
                  </tr>
                ))}
                <tr className="border-t border-blueprint-line/50 font-bold">
                  <td colSpan={3} className="px-1.5 py-0.5">
                    합계{hull.spacing ? " (두 선체)" : ""}
                  </td>
                  <td className="px-1.5 py-0.5 text-right">{plan.total.toFixed(2)}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <KeyList
            title="표시 LEGEND"
            items={[
              [<Swatch key="h" kind="hatch" />, "탱크류(배터리 · 연료전지 · 탱크 · 수조)"],
              [<Swatch key="z" kind="hazard" />, "위험 구역 HAZARDOUS AREA"],
              [<Swatch key="e" kind="equip" />, "장비 자리(모형 이름표 부품)"],
              [<Swatch key="b" kind="bhd" />, "수밀격벽 WT BHD"],
            ]}
          />
        </>
      }
      render={(w, h) => {
        const frame = 22;
        const availW = w - SIDE_W - frame * 2 - 110;
        const availH = h - frame * 2 - 140;
        const s = Math.min(availW / L, availH / (yTop - yBot + 2 * half));
        const prof = { x: frame + 64, y: frame + 56, w: L * s, h: (yTop - yBot) * s };
        const pl = { x: prof.x, y: prof.y + prof.h + 74, w: L * s, h: 2 * half * s };
        const px = (x: number) => prof.x + (x + L / 2) * s;
        const py = (y: number) => prof.y + (yTop - y) * s;
        const pz = (z: number) => pl.y + (z + half) * s;
        // 구간 길이에 비례해 점 수를 늘려 둥근 선체(부유 쉼터)도 매끄럽게
        const seg = (a: number, b: number) => Math.max(8, Math.round(((b - a) / L) * 64));
        const side = (a: number, b: number) => {
          const xs = xsOf(a, b, seg(a, b));
          return [...xs.map((x) => `${px(x)},${py(deck(x))}`), ...[...xs].reverse().map((x) => `${px(x)},${py(keel(x))}`)].join(" ");
        };
        const top = (a: number, b: number, c: number) => {
          const xs = xsOf(a, b, seg(a, b));
          return [...xs.map((x) => `${px(x)},${pz(c + gun(x))}`), ...[...xs].reverse().map((x) => `${px(x)},${pz(c - gun(x))}`)].join(" ");
        };
        const rect = (x0: number, y0: number, x1: number, y1: number) => ({ x: Math.min(x0, x1), y: Math.min(y0, y1), width: Math.abs(x1 - x0), height: Math.abs(y1 - y0) });
        return {
          scale: printScale(s, w),
          svg: (
            <g>
              <defs>
                <pattern id="tank-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                  <line x1="0" y1="0" x2="0" y2="6" stroke={LINE} strokeOpacity="0.45" />
                </pattern>
              </defs>
              {/* ── 내부 측면도 ── */}
              <ViewTitle x={prof.x} y={prof.y} ko="내부 측면도" en={`INBOARD PROFILE · 물 위 정지 자세${hull.spacing ? " · 한쪽 선체" : ""}`} />
              {plan.rooms.map((r) => (r.kind === "tank" ? <polygon key={`pf${r.x0}`} points={side(r.x0, r.x1)} fill="url(#tank-hatch)" /> : null))}
              <polygon points={side(-L / 2, L / 2)} fill="none" stroke={LINE} strokeWidth="1.6" />
              <line x1={px(-L / 2) - 10} y1={py(0)} x2={px(L / 2) + 10} y2={py(0)} stroke={ACCENT} strokeDasharray="8 4" strokeOpacity="0.85" />
              <text x={px(L / 2) + 12} y={py(0) + 3} fill={ACCENT} fontSize="9">DWL</text>
              {plan.equipment.map((e) => (
                <rect key={`pe${e.name}`} {...rect(px(e.min[0]), py(e.min[1]), px(e.max[0]), py(e.max[1]))} fill="none" stroke={e.hazard ? FIRE : INNER} strokeDasharray="4 2" />
              ))}
              {plan.zones.map((z) => (
                <g key={`pz${z.name}`}>
                  <rect {...rect(px(z.min[0]), py(z.min[1]), px(z.max[0]), py(z.max[1]))} fill={FIRE} fillOpacity="0.08" stroke={FIRE} strokeDasharray="6 3" />
                  <text x={px(z.min[0]) + 3} y={py(z.max[1]) - 4} fill={FIRE} fontSize="8.5" fontWeight="700">
                    HAZARDOUS AREA · {z.name}
                  </text>
                </g>
              ))}
              {plan.rooms.map((r, i) =>
                r.hazard ? (
                  <g key={`ph${r.x0}`}>
                    <polygon points={side(r.x0, r.x1)} fill="none" stroke={FIRE} strokeWidth="1.3" strokeDasharray="6 3" />
                    <text x={px((r.x0 + r.x1) / 2)} y={py(keel((r.x0 + r.x1) / 2)) + 12} fill={FIRE} fontSize="8.5" fontWeight="700" textAnchor="middle">
                      HAZ · C{i + 1}
                    </text>
                  </g>
                ) : null,
              )}
              {plan.bulkheads.map((bx) => (
                <g key={`pb${bx}`}>
                  <line x1={px(bx)} y1={py(keel(bx))} x2={px(bx)} y2={py(deck(bx))} stroke={LINE} strokeWidth="2.6" />
                  <text x={px(bx)} y={py(deck(bx)) - 5} fill={ACCENT} fontSize="8.5" fontWeight="700" textAnchor="middle">
                    FR{Math.round((bx + L / 2) / spacing)}
                  </text>
                </g>
              ))}
              {plan.rooms.map((r, i) => {
                const cx = (r.x0 + r.x1) / 2;
                return (
                  <text key={`pt${r.x0}`} x={px(cx)} y={py((deck(cx) + keel(cx)) / 2) + 3} fill={LINE} fontSize="10" fontWeight="700" textAnchor="middle">
                    C{i + 1}
                  </text>
                );
              })}
              {/* 늑골 번호 */}
              {frames.map((f) =>
                f.n % every === 0 ? (
                  <text key={f.n} x={px(f.x)} y={py(yBot) + 16} fill={LINE} fillOpacity="0.7" fontSize="8" textAnchor="middle">
                    {f.n === 0 ? "FR0" : f.n}
                  </text>
                ) : null,
              )}

              {/* ── 탱크 윗면 평면 ── */}
              <ViewTitle x={pl.x} y={pl.y} ko="탱크 윗면 평면" en="TANK TOP PLAN · 갑판 아래" />
              {centers.map((c) =>
                plan.rooms.map((r) => (r.kind === "tank" ? <polygon key={`tf${c}${r.x0}`} points={top(r.x0, r.x1, c)} fill="url(#tank-hatch)" /> : null)),
              )}
              {centers.map((c) => (
                <polygon key={`tl${c}`} points={top(-L / 2, L / 2, c)} fill="none" stroke={LINE} strokeWidth="1.6" />
              ))}
              <line x1={px(-L / 2) - 10} y1={pz(0)} x2={px(L / 2) + 10} y2={pz(0)} stroke={ACCENT} strokeOpacity="0.8" strokeDasharray="10 3 2 3" />
              <text x={px(-L / 2) - 12} y={pz(0) + 3} fill={ACCENT} fontSize="9" textAnchor="end">CL</text>
              {plan.equipment.map((e) => (
                <rect key={`te${e.name}`} {...rect(px(e.min[0]), pz(e.min[2]), px(e.max[0]), pz(e.max[2]))} fill="none" stroke={e.hazard ? FIRE : INNER} strokeDasharray="4 2" />
              ))}
              {plan.zones.map((z) => (
                <rect key={`tz${z.name}`} {...rect(px(z.min[0]), pz(z.min[2]), px(z.max[0]), pz(z.max[2]))} fill={FIRE} fillOpacity="0.08" stroke={FIRE} strokeDasharray="6 3" />
              ))}
              {centers.map((c) =>
                plan.rooms.map((r) =>
                  r.hazard ? <polygon key={`th${c}${r.x0}`} points={top(r.x0, r.x1, c)} fill="none" stroke={FIRE} strokeWidth="1.3" strokeDasharray="6 3" /> : null,
                ),
              )}
              {/* 개념 배치가 풀지 못한 과제: 위험 구역이 사람 있는 곳 · 크레인과 겹치면 숨기지 않고 적어 둡니다 */}
              {plan.conflicts.map((c, i) => (
                <text key={`cf${c.zone}`} x={pl.x} y={pl.y + pl.h + 22 + i * 13} fill={FIRE} fontSize="9.5" fontWeight="700">
                  ⚠ 검토 필요: {c.zone} 위험 구역과 겹침 — {c.near.join(" · ")} → 가스밀 방화 격벽 · 이격 · 낙하물 보호
                </text>
              ))}
              {centers.map((c) =>
                plan.bulkheads.map((bx) => (
                  <line key={`tb${c}${bx}`} x1={px(bx)} y1={pz(c - gun(bx))} x2={px(bx)} y2={pz(c + gun(bx))} stroke={LINE} strokeWidth="2.6" />
                )),
              )}
            </g>
          ),
        };
      }}
    />
  );
}

/** 범례 견본 */
function Swatch({ kind }: { kind: "hatch" | "hazard" | "equip" | "bhd" }) {
  return (
    <svg width="22" height="12" aria-hidden="true">
      {kind === "hatch" && (
        <>
          <rect x="1" y="1" width="20" height="10" fill="none" stroke={LINE} strokeOpacity="0.6" />
          {[0, 5, 10, 15].map((x) => (
            <line key={x} x1={x + 1} y1="11" x2={x + 8} y2="1" stroke={LINE} strokeOpacity="0.6" />
          ))}
        </>
      )}
      {kind === "hazard" && <rect x="1" y="1" width="20" height="10" fill={FIRE} fillOpacity="0.1" stroke={FIRE} strokeDasharray="4 2" />}
      {kind === "equip" && <rect x="1" y="1" width="20" height="10" fill="none" stroke={INNER} strokeDasharray="3 2" />}
      {kind === "bhd" && <line x1="11" y1="0" x2="11" y2="12" stroke={LINE} strokeWidth="2.6" />}
    </svg>
  );
}
