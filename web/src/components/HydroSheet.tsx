"use client";

// 정수력 곡선 시트(HYDROSTATIC CURVES). 실제 곡선도처럼 세로축 = 흘수, 항목마다 가로 눈금을 따로 두고
// 곡선이 겹치지 않게 끝점을 엇갈리게 배치합니다. 오른쪽에는 복원정 곡선(GZ, lib/stability.ts — KG 는 가정).
// 곡선은 촘촘한 흘수로, 아래 표는 20% 간격(점 = 표의 흘수). 계산은 lib/hydrostatics.ts.
import { useMemo } from "react";
import { ACCENT, KeyList, LINE, SheetFrame, SIDE_W, Table, ViewTitle } from "@/components/sheetParts";
import { formatMm } from "@/lib/blueprint";
import type { HullParams } from "@/lib/hullForm";
import { CURVES, hydrostaticCurve, hydrostaticTable, SEAWATER } from "@/lib/hydrostatics";
import { scaleHull } from "@/lib/linesPlan";
import { KG_RATIO, stability } from "@/lib/stability";
import { HULLS } from "@/lib/shipModels";
import type { Vessel } from "@/lib/types";

const ROW = 15;
const fmt = (v: number, unit: string) => (unit === "" ? v.toFixed(3) : Math.abs(v) >= 100 ? v.toFixed(0) : v.toFixed(2));
const NUM = ["①", "②", "③", "④", "⑤", "⑥", "⑦", "⑧"];

export default function HydroSheet({ vessel, className = "" }: { vessel: Vessel; className?: string }) {
  const base = HULLS[vessel.slug as keyof typeof HULLS] as HullParams | undefined;
  const lengthM = vessel.assumed_length_m;
  const hull = useMemo(() => (base ? scaleHull(base, (lengthM ?? base.length) / base.length) : null), [base, lengthM]);
  const rows = useMemo(() => (hull ? hydrostaticTable(hull) : []), [hull]);
  const curve = useMemo(() => (hull ? hydrostaticCurve(hull) : []), [hull]);
  const stab = useMemo(() => (hull ? stability(hull) : null), [hull]);
  if (!hull || rows.length < 2) return <p className={`bg-blueprint p-4 text-sm text-blueprint-line ${className}`}>이 배는 선형 숫자가 없어 정수력 곡선을 그릴 수 없어요.</p>;

  // 곡선마다 눈금: 양수 항목은 0 부터, 앞뒤 위치(LCB · LCF)는 최소~최대. 끝점이 겹치지 않게 차지하는 너비를 엇갈림
  const scales = CURVES.map((c, i) => {
    const vals = curve.map((r) => r[c.key]);
    const signed = c.key === "lcb" || c.key === "lcf";
    const lo = signed ? Math.min(...vals) : 0;
    const hi = Math.max(...vals);
    const span = signed ? 0.22 : 0.42 + i * 0.075;
    const start = signed ? (c.key === "lcb" ? 0.04 : 0.3) : 0;
    return { ...c, lo, hi: hi === lo ? lo + 1 : hi, span, start, n: NUM[i] };
  });
  const cat = Boolean(hull.spacing);

  return (
    <SheetFrame
      vessel={vessel}
      sheet="hydro"
      className={className}
      ariaLabel={`${vessel.name} 개념 정수력 곡선과 정수력 표`}
      notes={[
        "선형 숫자로 계산한 형(型) 값 · 외판 두께 · 부가물 무시",
        "배 무게를 몰라 실제 뜨는 흘수는 알 수 없음 · DWL 은 가정",
        ...(cat ? ["쌍동선: 두 선체 합(가로 관성은 선체 간격 포함)"] : []),
      ]}
      revisions={[["A", "2026-12-02", "최초 작성(정수력 곡선 · 표)"]]}
      side={
        <>
          <KeyList title="곡선 CURVES · 눈금(0 ~ 최대)" items={scales.map((c) => [c.n, `${c.ko} ${fmt(c.lo, c.unit)}~${fmt(c.hi, c.unit)} ${c.unit}`])} />
          <Table
            title="계산 조건 CONDITIONS"
            keyWidth={78}
            rows={[
              ["바닷물 밀도", `${SEAWATER} t/m³`],
              ["자세", "트림 · 횡경사 없음"],
              ["앞뒤 위치", "⊗(가운데) 기준, 선수 +"],
              ["높이", "BL 위"],
              ["KG (가정)", `깊이 × ${KG_RATIO}${stab ? ` = ${stab.kg.toFixed(2)} m` : ""}`],
            ]}
          />
        </>
      }
      render={(w, h) => {
        const frame = 22;
        const tableH = 22 + (rows.length + 2) * ROW; // 머리 줄은 단위가 길어 두 줄(ROW × 2)
        // 왼쪽 58% 는 정수력 곡선, 오른쪽은 복원정 곡선
        const fullW = w - SIDE_W - frame * 2 - 120;
        const chart = { x: frame + 70, y: frame + 46, w: fullW * 0.58, h: h - frame * 2 - tableH - 110 };
        const gz = { x: chart.x + chart.w + 64, y: chart.y, w: fullW - chart.w - 64, h: chart.h * 0.6 };
        const maxT = curve[curve.length - 1].draft * 1.06;
        const cy = (t: number) => chart.y + chart.h - (t / maxT) * chart.h;
        const cx = (s: (typeof scales)[number], v: number) => chart.x + (s.start + ((v - s.lo) / (s.hi - s.lo)) * s.span) * chart.w;
        const dwl = rows.find((r) => r.dwl)!;
        return {
          svg: (
            <g>
              <ViewTitle x={chart.x} y={chart.y} ko="정수력 곡선" en={`HYDROSTATIC CURVES${cat ? " · 두 선체 합" : ""}`} />
              {/* 흘수 눈금(가로선) */}
              {rows.map((r) => (
                <g key={r.draft}>
                  <line x1={chart.x} y1={cy(r.draft)} x2={chart.x + chart.w} y2={cy(r.draft)} stroke={r.dwl ? ACCENT : LINE} strokeOpacity={r.dwl ? 0.9 : 0.25} strokeDasharray={r.dwl ? "8 4" : undefined} />
                  <text x={chart.x - 8} y={cy(r.draft) + 3} fill={r.dwl ? ACCENT : LINE} fontSize="9" textAnchor="end">
                    {r.dwl ? "DWL " : ""}
                    {formatMm(r.draft)}
                  </text>
                </g>
              ))}
              {/* 세로 눈금(10칸) */}
              {Array.from({ length: 11 }, (_, i) => (
                <line key={i} x1={chart.x + (chart.w * i) / 10} y1={cy(0)} x2={chart.x + (chart.w * i) / 10} y2={chart.y} stroke={LINE} strokeOpacity={i % 5 === 0 ? 0.3 : 0.12} />
              ))}
              <line x1={chart.x} y1={cy(0)} x2={chart.x + chart.w} y2={cy(0)} stroke={LINE} />
              <line x1={chart.x} y1={cy(0)} x2={chart.x} y2={chart.y - 4} stroke={LINE} />
              <text x={chart.x - 8} y={cy(0) + 3} fill={LINE} fontSize="9" textAnchor="end">BL 0</text>
              <text x={chart.x - 56} y={chart.y - 2} fill={LINE} fontSize="9" opacity="0.8">흘수 T (mm)</text>
              <text x={chart.x + chart.w} y={cy(0) + 16} fill={LINE} fontSize="8.5" opacity="0.75" textAnchor="end">
                가로 눈금은 곡선마다 다름(오른쪽 표 참조)
              </text>
              {/* 곡선 + 끝 번호 */}
              {scales.map((s, i) => {
                const pts = curve.map((r) => `${cx(s, r[s.key]).toFixed(1)},${cy(r.draft).toFixed(1)}`).join(" ");
                const top = curve[curve.length - 1];
                return (
                  <g key={s.key}>
                    <polyline points={pts} fill="none" stroke={i === 0 ? ACCENT : LINE} strokeWidth={i === 0 ? 1.8 : 1.2} />
                    {rows.map((r) => (
                      <circle key={r.draft} cx={cx(s, r[s.key])} cy={cy(r.draft)} r="1.8" fill={i === 0 ? ACCENT : LINE} />
                    ))}
                    <text x={cx(s, top[s.key])} y={cy(top.draft) - 8 - (i % 2) * 11} fill={i === 0 ? ACCENT : LINE} fontSize="11" fontWeight="700" textAnchor="middle">
                      {s.n}
                    </text>
                  </g>
                );
              })}
              {stab && <GzChart area={gz} st={stab} cat={cat} />}
              {/* 설계 수선에서 배수량 읽기 */}
              <text x={chart.x + 6} y={cy(dwl.draft) - 5} fill={ACCENT} fontSize="9.5" fontWeight="700">
                DWL 에서 Δ = {dwl.displacement.toFixed(1)} t (가정 흘수)
              </text>
            </g>
          ),
          html: (
            <div className="absolute text-[10px] text-blueprint-line" style={{ left: frame + 12, top: h - frame - tableH - 6, width: w - SIDE_W - frame * 2 - 18 }}>
              <p className="mb-1 font-bold">
                정수력 표 HYDROSTATIC TABLE <span className="font-normal opacity-60">· 계산 값 · 흘수는 가정</span>
              </p>
              <table className="w-full table-fixed border border-blueprint-line/50 text-right tabular-nums">
                <thead>
                  <tr className="border-b border-blueprint-line/50 leading-tight" style={{ height: ROW * 2 }}>
                    {["흘수 T mm", "Δ t", "∇ m³", "Awp m²", "TPC t/cm", "LCB m", "LCF m", "KB m", "KMt m", "BMl m", "MCT t·m/cm", "Cb", "Cw"].map((k) => (
                      <th key={k} className="border-l border-blueprint-line/20 px-1 font-bold first:border-l-0">
                        {k}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.draft} className={`border-b border-blueprint-line/15 last:border-b-0 ${r.dwl ? "text-blueprint-accent" : ""}`} style={{ height: ROW }}>
                      {[
                        `${r.dwl ? "DWL " : ""}${formatMm(r.draft)}`,
                        r.displacement.toFixed(2),
                        r.volume.toFixed(2),
                        r.awp.toFixed(2),
                        r.tpc.toFixed(3),
                        r.lcb.toFixed(2),
                        r.lcf.toFixed(2),
                        r.kb.toFixed(2),
                        r.kmt.toFixed(2),
                        r.bml.toFixed(1),
                        r.mct.toFixed(3),
                        r.cb.toFixed(3),
                        r.cw.toFixed(3),
                      ].map((v, i) => (
                        <td key={i} className="border-l border-blueprint-line/20 px-1 first:border-l-0">
                          {v}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ),
        };
      }}
    />
  );
}

/**
 * 복원정 곡선(GZ CURVE): 가로 = 기울기(도), 세로 = 복원정(m). 원점에서 뻗는 점선은 초기 기울기(GM) —
 * 57.3°(1 라디안)에서 높이가 GM 이 되는 선이라, 곡선의 처음이 이 선을 따라가면 계산이 서로 맞는 것입니다.
 */
function GzChart({ area, st, cat }: { area: { x: number; y: number; w: number; h: number }; st: NonNullable<ReturnType<typeof stability>>; cat: boolean }) {
  const maxDeg = st.curve[st.curve.length - 1].deg;
  const top = Math.max(0.1, st.maxGz) * 1.2;
  const step = top > 2 ? 0.5 : top > 1 ? 0.25 : top > 0.4 ? 0.1 : 0.05;
  const gx = (deg: number) => area.x + (deg / maxDeg) * area.w;
  const gy = (v: number) => area.y + area.h - (Math.max(0, v) / top) * area.h;
  const ticks = Array.from({ length: Math.floor(top / step) + 1 }, (_, i) => i * step);
  // GM 선: GZ = GM × 기울기(rad). 그림 위로 넘어가면 위 끝에서 자름
  const gmEnd = Math.min(maxDeg, ((top / Math.max(st.gm, 1e-6)) * 180) / Math.PI);
  const lines = [
    `KG ${st.kg.toFixed(2)} m (가정) → GM₀ = KMt − KG = ${st.gm.toFixed(2)} m`,
    `GZ 최대 ${st.maxGz.toFixed(2)} m @ ${st.maxDeg}° · 넓이 0–30° ${st.area30.toFixed(3)} m·rad`,
    st.deckDeg !== null ? `갑판 끝이 잠기는 기울기 약 ${st.deckDeg.toFixed(0)}°` : "60° 까지 갑판 끝이 잠기지 않음",
    cat ? "쌍동선: 가로 갑판 · 갑판 위 구조의 부력은 넣지 않음" : "참고 기준(IS Code): GM₀ ≥ 0.15 m · GZ ≥ 0.20 m(30°↑) · 넓이 ≥ 0.055",
    "KG 가 가정이라 참고 값 · 복원성 판정 아님",
  ];
  return (
    <g>
      <ViewTitle x={area.x} y={area.y} ko="복원정 곡선" en="GZ CURVE · KG 가정" />
      {ticks.map((v) => (
        <g key={v}>
          <line x1={area.x} y1={gy(v)} x2={area.x + area.w} y2={gy(v)} stroke={LINE} strokeOpacity={v === 0 ? 1 : 0.18} />
          <text x={area.x - 6} y={gy(v) + 3} fill={LINE} fontSize="8.5" textAnchor="end">
            {v.toFixed(step < 0.1 ? 2 : step < 0.5 ? 1 : 1)}
          </text>
        </g>
      ))}
      {Array.from({ length: maxDeg / 10 + 1 }, (_, i) => i * 10).map((d) => (
        <g key={d}>
          <line x1={gx(d)} y1={area.y} x2={gx(d)} y2={area.y + area.h} stroke={LINE} strokeOpacity={d === 0 ? 1 : 0.14} />
          <text x={gx(d)} y={area.y + area.h + 13} fill={LINE} fontSize="8.5" textAnchor="middle">
            {d}°
          </text>
        </g>
      ))}
      <text x={area.x - 34} y={area.y - 2} fill={LINE} fontSize="9" opacity="0.8">GZ (m)</text>
      <text x={area.x + area.w} y={area.y + area.h + 26} fill={LINE} fontSize="8.5" opacity="0.75" textAnchor="end">기울기(도)</text>
      {/* 초기 기울기 = GM */}
      <line x1={gx(0)} y1={gy(0)} x2={gx(gmEnd)} y2={gy((st.gm * gmEnd * Math.PI) / 180)} stroke={LINE} strokeOpacity="0.6" strokeDasharray="5 4" />
      {/* 이름은 선 가운데쯤 왼쪽에(위 끝에는 '갑판 끝 잠김' 글자가 올 수 있음) */}
      <text x={gx(gmEnd * 0.55) - 5} y={gy((st.gm * gmEnd * 0.55 * Math.PI) / 180) - 3} fill={LINE} fontSize="8.5" opacity="0.8" textAnchor="end">GM₀</text>
      {/* 갑판 끝 잠김 */}
      {st.deckDeg !== null && (
        <g>
          <line x1={gx(st.deckDeg)} y1={area.y + 14} x2={gx(st.deckDeg)} y2={area.y + area.h} stroke={LINE} strokeOpacity="0.5" strokeDasharray="2 3" />
          <text x={gx(st.deckDeg)} y={area.y + 10} fill={LINE} fontSize="8" opacity="0.8" textAnchor="middle">갑판 끝 잠김</text>
        </g>
      )}
      <polyline points={st.curve.map((r) => `${gx(r.deg).toFixed(1)},${gy(r.gz).toFixed(1)}`).join(" ")} fill="none" stroke={ACCENT} strokeWidth="1.8" />
      {st.curve.map((r) => (
        <circle key={r.deg} cx={gx(r.deg)} cy={gy(r.gz)} r="1.8" fill={ACCENT} />
      ))}
      {lines.map((t, i) => (
        <text key={i} x={area.x - 34} y={area.y + area.h + 46 + i * 13} fill={i === 0 ? ACCENT : LINE} fontSize="9" opacity={i >= 3 ? 0.75 : 1} fontWeight={i === 0 ? 700 : 400}>
          {t}
        </text>
      ))}
    </g>
  );
}
