"use client";

// 추진 · 전기 계통도 시트(SINGLE LINE DIAGRAM): 가운데 직류 모선, 왼쪽 만드는 쪽(태양광 · 수소 · 육상 충전) + 배터리,
// 오른쪽 쓰는 쪽(추진 · 선내 부하). 모선에 붙는 줄마다 차단기(작은 네모). 정격 숫자는 쓰지 않습니다. 데이터는 lib/systems.ts.
import { ACCENT, KeyList, LINE, SheetFrame, SIDE_W, ViewTitle } from "@/components/sheetParts";
import { sldLayout, systemOf, type Sym } from "@/lib/systems";
import type { Vessel } from "@/lib/types";

const SYM_KO: [Sym, string][] = [
  ["pv", "태양광 패널"],
  ["shore", "육상 전원 접속"],
  ["h2", "수소 탱크"],
  ["valve", "감압 밸브"],
  ["fc", "연료전지"],
  ["conv", "직류 변환기(MPPT · 충전기 · DC/DC)"],
  ["inv", "인버터(직류 → 교류)"],
  ["battery", "배터리"],
  ["bms", "배터리 관리 장치 + 주 차단기"],
  ["motor", "전동기"],
  ["prop", "추진기"],
  ["load", "선내 부하"],
];

export default function SingleLine({ vessel, className = "" }: { vessel: Vessel; className?: string }) {
  const sys = systemOf(vessel.slug);
  return (
    <SheetFrame
      vessel={vessel}
      sheet="sld"
      className={className}
      ariaLabel={`${vessel.name} 개념 추진 · 전기 계통도`}
      notes={["개념 계통 · 정격(kW · V · Ah)은 적지 않음", "모선 줄마다 차단기(□), 비상 정지 = 주 차단기 엶", "IMD = 모선 절연 감시(누전 경보)"]}
      revisions={[
        ["A", "2026-12-02", "최초 작성(직류 모선)"],
        ["B", "2026-12-07", "배터리 보호 · IMD · 비상 전원"],
      ]}
      side={
        <KeyList
          title="기호 SYMBOLS"
          items={[
            ...SYM_KO.map(([s, ko]) => [
              <svg key={s} width="26" height="22" aria-hidden="true">
                <SymIcon sym={s} x={13} y={11} r={9} />
              </svg>,
              ko,
            ] as [React.ReactNode, string]),
            [
              <svg key="cb" width="26" height="22" aria-hidden="true">
                <rect x="9" y="7" width="8" height="8" fill="var(--color-blueprint)" stroke={LINE} />
              </svg>,
              "차단기",
            ],
          ]}
        />
      }
      render={(w, h) => {
        const frame = 22;
        const area = { x: frame + 30, y: frame + 70, w: w - SIDE_W - frame * 2 - 50, h: h - frame * 2 - 110 };
        const lay = sldLayout(sys, area);
        const r = Math.min(17, lay.rowH * 0.22);
        const leftRows = sys.sources.length; // 마지막 왼쪽 줄 = 배터리
        return {
          svg: (
            <g>
              <defs>
                <marker id="sld-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                  <path d="M0,1 L9,5 L0,9" fill="none" stroke={ACCENT} strokeWidth="1.4" />
                </marker>
              </defs>
              <ViewTitle x={area.x} y={area.y - 20} ko="추진 · 전기 계통도" en="SINGLE LINE DIAGRAM · 직류 모선 방식(개념)" />
              <text x={area.x} y={area.y - 2} fill={LINE} fillOpacity="0.7" fontSize="9">
                ← 전기를 만드는 쪽 · 저장
              </text>
              <text x={area.x + area.w} y={area.y - 2} fill={LINE} fillOpacity="0.7" fontSize="9" textAnchor="end">
                전기를 쓰는 쪽 →
              </text>
              {/* 직류 모선 */}
              <line x1={lay.busX} y1={lay.busTop} x2={lay.busX} y2={lay.busBottom} stroke={ACCENT} strokeWidth="5" />
              <text x={lay.busX} y={lay.busTop - 10} fill={ACCENT} fontSize="10" fontWeight="700" textAnchor="middle">
                직류 모선 DC BUS
              </text>
              {/* 절연 감시 장치(IMD): 접지하지 않는 직류 모선에서 누전을 알아채 경보. 모선 아래 끝에 붙여 그림 */}
              <line x1={lay.busX} y1={lay.busBottom} x2={lay.busX} y2={lay.busBottom + 14} stroke={LINE} strokeWidth="1.2" />
              <rect x={lay.busX - 17} y={lay.busBottom + 14} width="34" height="16" fill="var(--color-blueprint)" stroke={LINE} strokeWidth="1.2" />
              <text x={lay.busX} y={lay.busBottom + 25.5} fill={LINE} fontSize="9" fontWeight="700" textAnchor="middle">
                IMD
              </text>
              {/* 줄: 장비끼리 · 모선까지 연결 + 차단기 */}
              {[...new Set(lay.nodes.map((n) => `${n.side}${n.row}`))].map((k) => {
                const row = lay.nodes.filter((n) => `${n.side}${n.row}` === k);
                const y = row[0].y;
                const left = row[0].side === "L";
                const battery = left && row[0].row === leftRows;
                const near = left ? row[row.length - 1].x + r : row[0].x - r; // 모선 쪽 장비 끝
                const cb = left ? lay.busX - 22 : lay.busX + 22;
                return (
                  <g key={k}>
                    {row.slice(1).map((n, j) => (
                      <line key={j} x1={row[j].x + r} y1={y} x2={n.x - r} y2={y} stroke={LINE} strokeWidth="1.3" markerEnd="url(#sld-arrow)" />
                    ))}
                    <line
                      x1={near}
                      y1={y}
                      x2={lay.busX}
                      y2={y}
                      stroke={battery ? ACCENT : LINE}
                      strokeWidth="1.3"
                      // 흐름 방향: 만드는 쪽 → 모선 → 쓰는 쪽, 배터리는 양방향
                      markerStart={battery || !left ? "url(#sld-arrow)" : undefined}
                      markerEnd={battery || left ? "url(#sld-arrow)" : undefined}
                    />
                    <rect x={cb - 4} y={y - 4} width="8" height="8" fill="var(--color-blueprint)" stroke={LINE} />
                    {battery && (
                      <text x={(near + lay.busX) / 2} y={y - 8} fill={ACCENT} fontSize="8.5" textAnchor="middle">
                        충전 ⇄ 방전
                      </text>
                    )}
                  </g>
                );
              })}
              {/* 장비 기호 + 이름 */}
              {lay.nodes.map((n, i) => (
                <g key={i}>
                  <SymIcon sym={n.node.sym} x={n.x} y={n.y} r={r} />
                  {n.node.count && n.node.count > 1 && (
                    <text x={n.x + r + 2} y={n.y - r + 2} fill={ACCENT} fontSize="10" fontWeight="700">
                      ×{n.node.count}
                    </text>
                  )}
                  <text x={n.x} y={n.y + r + 13} fill={LINE} fontSize="9.5" textAnchor="middle">
                    {n.node.ko}
                  </text>
                </g>
              ))}
              {sys.note && (
                <text x={area.x} y={area.y + area.h + 6} fill={ACCENT} fontSize="9.5">
                  ※ {sys.note}
                </text>
              )}
            </g>
          ),
        };
      }}
    />
  );
}

/** 계통도 기호(단순화). 실제 도면 기호(IEC 60617)의 모양을 참고해 다시 그렸습니다 */
function SymIcon({ sym, x, y, r }: { sym: Sym; x: number; y: number; r: number }) {
  const st = { fill: "var(--color-blueprint)", stroke: LINE, strokeWidth: 1.3 };
  const t = (s: string, size = r * 0.75) => (
    <text x={x} y={y + size * 0.36} fill={LINE} fontSize={size} fontWeight="700" textAnchor="middle">
      {s}
    </text>
  );
  switch (sym) {
    case "pv":
      return (
        <g>
          <rect x={x - r} y={y - r * 0.7} width={2 * r} height={1.4 * r} {...st} />
          <line x1={x - r} y1={y + r * 0.7} x2={x + r} y2={y - r * 0.7} stroke={LINE} />
          <path d={`M${x - r * 0.6},${y - r * 1.3} l${r * 0.35},${r * 0.45} M${x - r * 0.1},${y - r * 1.4} l${r * 0.35},${r * 0.45}`} stroke={ACCENT} />
        </g>
      );
    case "shore":
      return (
        <g>
          <circle cx={x} cy={y} r={r * 0.8} {...st} />
          <line x1={x - r * 0.3} y1={y - r * 0.35} x2={x - r * 0.3} y2={y + r * 0.35} stroke={LINE} strokeWidth="2" />
          <line x1={x + r * 0.3} y1={y - r * 0.35} x2={x + r * 0.3} y2={y + r * 0.35} stroke={LINE} strokeWidth="2" />
        </g>
      );
    case "h2":
      return (
        <g>
          <rect x={x - r} y={y - r * 0.65} width={2 * r} height={1.3 * r} rx={r * 0.65} {...st} />
          {t("H₂")}
        </g>
      );
    case "valve":
      return <path d={`M${x - r * 0.8},${y - r * 0.5} L${x + r * 0.8},${y + r * 0.5} L${x + r * 0.8},${y - r * 0.5} L${x - r * 0.8},${y + r * 0.5} Z`} {...st} />;
    case "fc":
      return (
        <g>
          <rect x={x - r} y={y - r} width={2 * r} height={2 * r} {...st} />
          {t("FC")}
        </g>
      );
    case "conv":
    case "inv":
      return (
        <g>
          <rect x={x - r} y={y - r} width={2 * r} height={2 * r} {...st} />
          <line x1={x - r} y1={y + r} x2={x + r} y2={y - r} stroke={LINE} />
          <text x={x - r * 0.45} y={y - r * 0.2} fill={LINE} fontSize={r * 0.7} textAnchor="middle">=</text>
          <text x={x + r * 0.45} y={y + r * 0.75} fill={LINE} fontSize={r * 0.7} textAnchor="middle">
            {sym === "inv" ? "~" : "="}
          </text>
        </g>
      );
    case "battery":
      return (
        <g>
          <rect x={x - r} y={y - r} width={2 * r} height={2 * r} fill="var(--color-blueprint)" stroke="none" />
          {[-0.55, 0.05].map((dx) => (
            <g key={dx}>
              <line x1={x + dx * r} y1={y - r * 0.8} x2={x + dx * r} y2={y + r * 0.8} stroke={LINE} strokeWidth="1.6" />
              <line x1={x + (dx + 0.3) * r} y1={y - r * 0.4} x2={x + (dx + 0.3) * r} y2={y + r * 0.4} stroke={LINE} strokeWidth="3" />
            </g>
          ))}
        </g>
      );
    case "bms":
      // 배터리 관리 장치 + 주 차단기(접촉기): 네모 안에 끊어진 접점
      return (
        <g>
          <rect x={x - r} y={y - r * 0.75} width={2 * r} height={1.5 * r} {...st} />
          <line x1={x - r} y1={y} x2={x - r * 0.35} y2={y} stroke={LINE} strokeWidth="1.4" />
          <line x1={x - r * 0.35} y1={y} x2={x + r * 0.3} y2={y - r * 0.45} stroke={LINE} strokeWidth="1.4" />
          <line x1={x + r * 0.35} y1={y} x2={x + r} y2={y} stroke={LINE} strokeWidth="1.4" />
        </g>
      );
    case "motor":
      return (
        <g>
          <circle cx={x} cy={y} r={r} {...st} />
          {t("M", r * 0.95)}
        </g>
      );
    case "prop":
      return (
        <g>
          <rect x={x - r} y={y - r} width={2 * r} height={2 * r} fill="var(--color-blueprint)" stroke="none" />
          <ellipse cx={x} cy={y - r * 0.5} rx={r * 0.3} ry={r * 0.5} {...st} />
          <ellipse cx={x} cy={y + r * 0.5} rx={r * 0.3} ry={r * 0.5} {...st} />
          <circle cx={x} cy={y} r={r * 0.18} fill={LINE} />
        </g>
      );
    case "load":
      return (
        <g>
          <circle cx={x} cy={y} r={r * 0.85} {...st} />
          <line x1={x - r * 0.6} y1={y - r * 0.6} x2={x + r * 0.6} y2={y + r * 0.6} stroke={LINE} />
          <line x1={x + r * 0.6} y1={y - r * 0.6} x2={x - r * 0.6} y2={y + r * 0.6} stroke={LINE} />
        </g>
      );
  }
}
