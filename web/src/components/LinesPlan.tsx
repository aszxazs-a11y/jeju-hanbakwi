"use client";

// 선도(LINES PLAN) 시트 — 도면 세트의 2번 시트. 실제 선도 형식을 따릅니다. (docs/drawing-research.md 3장 1단계)
//   측면도(SHEER PLAN) · 정면 선도(BODY PLAN, 왼쪽 선미 쪽 · 오른쪽 선수 쪽) · 반폭도(HALF-BREADTH PLAN)
//   + 스테이션(ST) · 수선(WL) · 버톡선(BT) 격자 + 오프셋 표 + 약어표 + 표제란
// 3D 모형 없이 선형 숫자(hulls.json)만으로 그리므로 WebGL 이 필요 없습니다. 계산은 lib/linesPlan.ts.
import { useEffect, useMemo, useRef, useState } from "react";
import { ACCENT, LINE, SheetBorder, Table, TitleBlock } from "@/components/sheetParts";
import { formatMeters, formatMm, printScale, sheetInfo, sheetSize } from "@/lib/blueprint";
import type { HullParams } from "@/lib/hullForm";
import { linesLayout, linesPlan, offsetText, scaleHull, type Lines, type Pt } from "@/lib/linesPlan";
import { HULLS, shipSpec } from "@/lib/shipModels";
import type { Vessel } from "@/lib/types";

const ROW = 15; // 오프셋 표 한 줄 높이(px)
const ABBR: [string, string][] = [
  ["AP", "선미 기준"],
  ["FP", "선수 기준"],
  ["ST", "스테이션"],
  ["WL", "수선"],
  ["DWL", "설계 수선"],
  ["BT", "버톡선"],
  ["BL", "기준선"],
  ["CL", "중심선"],
  ["ABL", "BL 위 높이"],
];

export default function LinesPlan({ vessel, className = "" }: { vessel: Vessel; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const spec = shipSpec(vessel.slug, vessel.assumed_length_m);
  const base = HULLS[vessel.slug as keyof typeof HULLS] as HullParams | undefined;
  const lengthM = vessel.assumed_length_m;
  const lines = useMemo(() => (base ? linesPlan(scaleHull(base, (lengthM ?? base.length) / base.length)) : null), [base, lengthM]);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    // 크기는 내림(sheetSize) — 반올림하면 그림이 틀보다 커져 스크롤 막대가 생겼다 사라지며 시트가 떨림
    const watch = new ResizeObserver(([e]) => {
      const next = sheetSize(e.contentRect.width, e.contentRect.height);
      setSize((s) => (s && s.w === next.w && s.h === next.h ? s : next));
    });
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  if (!lines) {
    return <p className={`bg-blueprint p-4 text-sm text-blueprint-line ${className}`}>이 배는 선형 숫자가 없어 선도를 그릴 수 없어요.</p>;
  }
  const catamaran = spec.hull.includes("쌍동");
  return (
    // 좁은 화면에서는 시트를 줄이지 않고 옆으로 밀어 보게 합니다(표 글자가 읽히도록)
    <div className={`overflow-auto bg-blueprint ${className}`}>
      <div
        ref={box}
        className="relative h-full min-h-[600px] w-full min-w-[1040px]"
        style={{
          backgroundImage:
            "linear-gradient(var(--color-blueprint-grid) 1px, transparent 1px), linear-gradient(90deg, var(--color-blueprint-grid) 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      >
        {size && <Sheet w={size.w} h={size.h} lines={lines} vessel={vessel} spec={spec} catamaran={catamaran} />}
      </div>
    </div>
  );
}

function Sheet(props: { w: number; h: number; lines: Lines; vessel: Vessel; spec: ReturnType<typeof shipSpec>; catamaran: boolean }) {
  const { w, h, lines: L, vessel, spec, catamaran } = props;
  const tableH = 22 + (L.offsets.length + 1) * ROW;
  const { s, bodyS, profile, body, plan, table } = linesLayout(w, h, L, tableH);
  const x0 = -L.length / 2;
  const x1 = L.length / 2;
  const px = (x: number) => profile.x + (x - x0) * s;
  const py = (hABL: number) => profile.y + (L.top - hABL) * s; // 측면도 세로(BL = 0)
  const by = (hABL: number) => body.y + (L.top - hABL) * bodyS; // 정면 선도 세로(축척이 따로일 수 있음)
  const pz = (z: number) => plan.y + z * s; // 반폭도: 중심선이 위(측면도 쪽)
  const cx = body.x + body.w / 2;
  const bz = (z: number, fore: boolean) => cx + (fore ? z : -z) * bodyS;
  const zoom = bodyS / s;
  const poly = (pts: Pt[], fx: (a: number) => number, fy: (b: number) => number) =>
    pts.map(([a, b]) => `${fx(a).toFixed(1)},${fy(b).toFixed(1)}`).join(" ");
  const half = L.stations.length >> 1; // 가운데 스테이션(5)
  const title = (x: number, y: number, ko: string, en: string) => (
    <text x={x} y={y - 12} fill={LINE} fontSize="11" fontWeight="700" letterSpacing="0.5">
      {ko} <tspan opacity="0.6">{en}</tspan>
    </text>
  );
  const info = sheetInfo(spec.drawingNo, "lines");
  const stGap = L.length / (L.stations.length - 1);

  return (
    <>
      <svg
        className="absolute inset-0"
        width={w}
        height={h}
        role="img"
        aria-label={`${vessel.name} 개념 선도: 측면도 · 정면 선도 · 반폭도와 오프셋 표`}
      >
        <SheetBorder w={w} h={h} />

        {/* ── 측면도 SHEER PLAN ── */}
        {title(profile.x, profile.y, "측면도", `SHEER PLAN${catamaran ? " · 한쪽 선체(DEMI-HULL)" : ""}`)}
        {/* 수선 격자: 측면도와 정면 선도에 같은 수선(정면 선도는 축척이 클 수 있어 따로 계산) */}
        {L.waterlines.map((wl) => {
          const y = py(wl.h);
          const st = wl.dwl ? { stroke: ACCENT, strokeOpacity: 0.9, strokeDasharray: "8 4" } : { stroke: LINE, strokeOpacity: 0.28 };
          return (
            <g key={`wl${wl.n}`}>
              <line x1={px(x0) - 8} y1={y} x2={px(x1) + 8} y2={y} {...st} />
              <line x1={body.x - 8} y1={by(wl.h)} x2={body.x + body.w + 8} y2={by(wl.h)} {...st} />
              <text x={px(x0) - 12} y={y + 3} fill={wl.dwl ? ACCENT : LINE} fontSize="9" textAnchor="end">
                {wl.dwl ? "DWL" : `WL${wl.n}`}
              </text>
              <text x={body.x + body.w + 12} y={by(wl.h) + 3} fill={wl.dwl ? ACCENT : LINE} fillOpacity="0.8" fontSize="8.5">
                {formatMm(wl.h)}
              </text>
            </g>
          );
        })}
        {/* 기준선 BL */}
        <line x1={px(x0) - 10} y1={py(0)} x2={px(x1) + 10} y2={py(0)} stroke={LINE} strokeWidth="1" />
        <line x1={body.x - 10} y1={by(0)} x2={body.x + body.w + 10} y2={by(0)} stroke={LINE} strokeWidth="1" />
        <text x={px(x0) - 12} y={py(0) + 3} fill={LINE} fontSize="9" textAnchor="end">BL</text>
        {/* 스테이션 격자 + 번호 */}
        {L.stations.map((st) => (
          <g key={`st${st.n}`}>
            <line x1={px(st.x)} y1={py(0)} x2={px(st.x)} y2={py(L.top)} stroke={LINE} strokeOpacity="0.28" />
            <line x1={px(st.x)} y1={pz(0)} x2={px(st.x)} y2={pz(L.maxHalf)} stroke={LINE} strokeOpacity="0.28" />
            <text x={px(st.x)} y={py(0) + 14} fill={LINE} fontSize="9" textAnchor="middle">
              {st.n}
            </text>
          </g>
        ))}
        <text x={px(x0)} y={py(0) + 26} fill={ACCENT} fontSize="8.5" fontWeight="700" textAnchor="middle">AP</text>
        <text x={px(x1)} y={py(0) + 26} fill={ACCENT} fontSize="8.5" fontWeight="700" textAnchor="middle">FP</text>
        <Midship x={px(L.stations[half].x)} y={py(0) + 24} />
        {/* 버톡선(세로 단면)이 선체 바닥을 지나는 선 */}
        {L.btCurves.map((c, i) =>
          c.length > 1 ? (
            <g key={`btp${i}`}>
              <polyline points={poly(c, px, py)} fill="none" stroke={LINE} strokeOpacity="0.75" strokeDasharray="5 2" />
              <text x={px(c[0][0]) + 4} y={py(c[0][1]) - 3} fill={LINE} fillOpacity="0.8" fontSize="8">
                BT{L.buttocks[i].n}
              </text>
            </g>
          ) : null,
        )}
        <polygon points={poly(L.outline, px, py)} fill="none" stroke={LINE} strokeWidth="1.7" />

        {/* ── 정면 선도 BODY PLAN ── */}
        {title(body.x, body.y, "정면 선도", `BODY PLAN${zoom > 1.05 ? ` · 축척 ×${zoom.toFixed(1)}` : ""}`)}
        <line x1={cx} y1={by(0) + 10} x2={cx} y2={by(L.top) - 6} stroke={ACCENT} strokeOpacity="0.85" strokeDasharray="10 3 2 3" />
        <text x={cx} y={by(0) + 22} fill={ACCENT} fontSize="9" textAnchor="middle">CL</text>
        <text x={cx - 8} y={by(0) + 34} fill={LINE} fillOpacity="0.75" fontSize="8.5" textAnchor="end">← 선미 쪽 ST 0–{half}</text>
        <text x={cx + 8} y={by(0) + 34} fill={LINE} fillOpacity="0.75" fontSize="8.5">선수 쪽 ST {half}–{L.stations.length - 1} →</text>
        {L.buttocks.map((bt, i) => {
          // 가는 선체는 버톡 간격이 좁아 이름이 겹치므로, 글자 폭(약 16px)보다 좁으면 이름을 생략(반폭도에 있음)
          const roomy = (bt.z - (i > 0 ? L.buttocks[i - 1].z : 0)) * bodyS >= 16;
          return [false, true].map((fore) => (
            <g key={`btb${bt.n}${fore}`}>
              <line x1={bz(bt.z, fore)} y1={by(0)} x2={bz(bt.z, fore)} y2={by(L.top)} stroke={LINE} strokeOpacity="0.28" />
              {roomy && (
                <text x={bz(bt.z, fore)} y={by(0) + 12} fill={LINE} fillOpacity="0.7" fontSize="7.5" textAnchor="middle">
                  BT{bt.n}
                </text>
              )}
            </g>
          ));
        })}
        {L.sections.map((sec, i) => {
          const sides = i === half ? [false, true] : [i > half];
          return sides.map((fore) => {
            return (
              <g key={`sec${i}${fore}`}>
                <polyline
                  points={poly(sec, (z) => bz(z, fore), by)}
                  fill="none"
                  stroke={i === half ? ACCENT : LINE}
                  strokeWidth={i === half ? 1.5 : 1.1}
                />
              </g>
            );
          });
        })}

        {[false, true].map((fore) =>
          stationLabels(L, half, fore, (z) => bz(z, fore), by).map((lb) => (
            <text key={`stl${fore}${lb.text}`} x={lb.x + (fore ? 4 : -4)} y={lb.y - 2} fill={LINE} fillOpacity="0.85" fontSize="8" textAnchor={fore ? "start" : "end"}>
              {lb.text}
            </text>
          )),
        )}

        {/* ── 반폭도 HALF-BREADTH PLAN ── */}
        {title(plan.x, plan.y, "반폭도", "HALF-BREADTH PLAN · 수선별 반폭")}
        <line x1={px(x0) - 10} y1={pz(0)} x2={px(x1) + 10} y2={pz(0)} stroke={ACCENT} strokeOpacity="0.85" strokeDasharray="10 3 2 3" />
        <text x={px(x0) - 12} y={pz(0) + 3} fill={ACCENT} fontSize="9" textAnchor="end">CL</text>
        {L.buttocks.map((bt) => (
          <g key={`bth${bt.n}`}>
            <line x1={px(x0) - 6} y1={pz(bt.z)} x2={px(x1) + 6} y2={pz(bt.z)} stroke={LINE} strokeOpacity="0.28" />
            <text x={px(x0) - 12} y={pz(bt.z) + 3} fill={LINE} fillOpacity="0.75" fontSize="8" textAnchor="end">
              BT{bt.n}
            </text>
          </g>
        ))}
        {L.wlCurves.map((c, i) =>
          c.length > 1 ? (
            <polyline
              key={`wlh${i}`}
              points={poly(c, px, pz)}
              fill="none"
              stroke={L.waterlines[i].dwl ? ACCENT : LINE}
              strokeOpacity={L.waterlines[i].dwl ? 1 : 0.75}
              strokeWidth={L.waterlines[i].dwl ? 1.4 : 1}
            />
          ) : null,
        )}
        <polyline points={poly(L.gunwale, px, pz)} fill="none" stroke={LINE} strokeWidth="1.7" />
        <line x1={px(x0)} y1={pz(0)} x2={px(x0)} y2={pz(L.gunwale[0][1])} stroke={LINE} strokeWidth="1.7" />
        <text x={px(0)} y={pz(L.gunwale[Math.floor(L.gunwale.length / 2)][1]) + 12} fill={LINE} fontSize="8.5" textAnchor="middle">
          갑판 가장자리 DECK AT SIDE
        </text>
      </svg>

      <OffsetTable lines={L} x={table.x} y={table.y} w={table.w} />

      {/* 오른쪽 칸: 요목 · 선도 기준 · 약어 · 표제란 */}
      <div className="absolute bottom-5 right-5 top-5 flex w-[226px] flex-col gap-2.5 text-[11px] text-blueprint-line">
        <Table
          title="주요 요목 PRINCIPAL PARTICULARS"
          rows={[
            ["전장 LOA", `${formatMeters(L.length)} (가정)`],
            [catamaran ? "선체 폭" : "형폭 B", `${formatMeters(vessel.assumed_beam_m && !catamaran ? vessel.assumed_beam_m : 2 * L.maxHalf)} (가정)`],
            ["깊이 D", `${formatMeters(L.depth)} (가정)`],
            ["흘수 T", `${formatMeters(L.draft)} (가정)`],
          ]}
        />
        <Table
          title="선도 기준 LINES DATA · mm"
          keyWidth={72}
          rows={[
            ["ST 간격", `${formatMm(stGap)} (10칸)`],
            ["WL 간격", `${formatMm(L.waterlines[0].h)} (DWL = WL2)`],
            ["BT 위치", L.buttocks.map((b) => formatMm(b.z)).join(" · ")],
            ["기준", "높이 BL · 반폭 CL"],
          ]}
        />
        <div className="border border-blueprint-line/50">
          <p className="border-b border-blueprint-line/50 px-2 py-1 font-bold">약어 ABBREVIATIONS</p>
          <dl className="grid grid-cols-2 gap-x-2 px-2 py-1 text-[10px] leading-snug">
            {ABBR.map(([k, v]) => (
              <div key={k} className="flex gap-1.5">
                <dt className="w-7 shrink-0 font-bold text-blueprint-accent">{k}</dt>
                <dd className="truncate">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="mt-auto">
          <TitleBlock
            title={`${info.ko} · ${info.en}`}
            vessel={vessel}
            drawingNo={info.no}
            sheet={info.of}
            scale={printScale(s, w)}
            notes={[
              "오프셋 mm · 높이는 BL 위, 반폭은 CL 에서",
              "선형 숫자(hulls.json)로 계산한 개념 선형 · 가정 값",
              ...(catamaran ? ["쌍동선은 한쪽 선체만 그림"] : []),
            ]}
            revisions={[["A", "2026-12-02", "최초 작성(선도 3면 · 오프셋 표)"]]}
          />
        </div>
      </div>
    </>
  );
}

/**
 * 정면 선도의 스테이션 번호. 평행 중앙부처럼 단면 끝이 거의 같은 자리인 스테이션은 "0–4" 처럼 한 번만 적어 글자가 겹치지 않게 합니다.
 */
function stationLabels(L: Lines, half: number, fore: boolean, fx: (z: number) => number, fy: (h: number) => number) {
  const idx = L.sections.map((_, i) => i).filter((i) => (fore ? i >= half : i <= half));
  const groups: { a: number; b: number; x: number; y: number }[] = [];
  for (const i of idx) {
    const end = L.sections[i][L.sections[i].length - 1];
    const x = fx(end[0]);
    const y = fy(end[1]);
    const last = groups[groups.length - 1];
    if (last && Math.hypot(last.x - x, last.y - y) < 10) last.b = i;
    else groups.push({ a: i, b: i, x, y });
  }
  return groups.map((g) => ({ text: g.a === g.b ? String(g.a) : `${g.a}–${g.b}`, x: g.x, y: g.y }));
}

/** 가운데 스테이션 표시(⊗, 실제 선도에서 배 길이 한가운데를 나타내는 기호) */
function Midship({ x, y }: { x: number; y: number }) {
  return (
    <g stroke={ACCENT} strokeWidth="1" fill="none">
      <circle cx={x} cy={y - 3} r="4.5" />
      <line x1={x - 3.2} y1={y - 6.2} x2={x + 3.2} y2={y + 0.2} />
      <line x1={x + 3.2} y1={y - 6.2} x2={x - 3.2} y2={y + 0.2} />
    </g>
  );
}

/** 오프셋 표: 실제 조선소에서 선체를 만들 때 읽는 숫자 표. 행 = 높이 · 반폭 종류, 열 = 스테이션 */
function OffsetTable({ lines, x, y, w }: { lines: Lines; x: number; y: number; w: number }) {
  const last = lines.stations.length - 1;
  return (
    <div className="absolute text-[10px] text-blueprint-line" style={{ left: x, top: y, width: w }}>
      <p className="mb-1 font-bold">
        오프셋 표 TABLE OF OFFSETS <span className="font-normal opacity-60">· mm · 가정 값 · — = 선체 밖</span>
      </p>
      <table className="w-full table-fixed border border-blueprint-line/50 tabular-nums">
        <thead>
          <tr className="border-b border-blueprint-line/50" style={{ height: ROW }}>
            <th className="w-[118px] px-1.5 text-left font-bold">ST.</th>
            {lines.stations.map((st) => (
              <th key={st.n} className="border-l border-blueprint-line/20 text-right pr-1 font-bold">
                {st.n === 0 ? "0 AP" : st.n === last ? `${st.n} FP` : st.n}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {lines.offsets.map((r) => (
            <tr key={r.label} className={`border-b border-blueprint-line/15 last:border-b-0 ${r.label.startsWith("DWL") ? "text-blueprint-accent" : ""}`} style={{ height: ROW }}>
              <th className="truncate px-1.5 text-left font-semibold opacity-85">{r.label}</th>
              {r.values.map((v, i) => (
                <td key={i} className="border-l border-blueprint-line/20 pr-1 text-right">
                  {offsetText(v)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
