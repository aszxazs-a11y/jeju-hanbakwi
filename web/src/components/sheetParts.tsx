"use client";

// 도면 시트들이 함께 쓰는 틀: 테두리 · 칸 번호 · 표 · 표제란, 그리고 시트 하나를 감싸는 SheetFrame.
// 실제 도면 세트는 시트마다 테두리 · 표제란 모양이 같아야 한 세트로 읽힙니다. (docs/drawing-research.md)
import { useEffect, useRef, useState, type ReactNode } from "react";
import { sheetInfo, sheetSize, type SheetId } from "@/lib/blueprint";
import { BRAND } from "@/lib/brand";
import { shipSpec } from "@/lib/shipModels";
import type { Vessel } from "@/lib/types";

export const LINE = "var(--color-blueprint-line)";
export const ACCENT = "var(--color-blueprint-accent)";
export const LIFE = "var(--color-blueprint-life)"; // 구명 설비
export const FIRE = "var(--color-blueprint-fire)"; // 소방 설비 · 위험 구역

/** 도면 테두리(이중선) + 칸 번호 띠. SVG 안에 넣습니다. */
export function SheetBorder({ w, h }: { w: number; h: number }) {
  return (
    <>
      <rect x="4" y="4" width={w - 8} height={h - 8} fill="none" stroke={LINE} strokeOpacity="0.55" strokeWidth="1.5" />
      <rect x="16" y="16" width={w - 32} height={h - 32} fill="none" stroke={LINE} strokeOpacity="0.45" />
      <ZoneMarks w={w} h={h} />
    </>
  );
}

/** 테두리 칸 번호: 가로 1–8(위 · 아래 띠), 세로 A–D(왼쪽 · 오른쪽 띠). 실제 도면에서 "C-5 칸" 처럼 위치를 말할 때 씁니다. */
function ZoneMarks({ w, h }: { w: number; h: number }) {
  const cols = 8;
  const rows = 4;
  const out: ReactNode[] = [];
  for (let i = 0; i < cols; i++) {
    const x = 16 + ((w - 32) * (i + 0.5)) / cols;
    const xl = 16 + ((w - 32) * i) / cols;
    if (i > 0) {
      out.push(<line key={`ct${i}`} x1={xl} y1={4} x2={xl} y2={16} stroke={LINE} strokeOpacity="0.45" />);
      out.push(<line key={`cb${i}`} x1={xl} y1={h - 16} x2={xl} y2={h - 4} stroke={LINE} strokeOpacity="0.45" />);
    }
    out.push(<text key={`tt${i}`} x={x} y={13} fill={LINE} fillOpacity="0.6" fontSize="8" textAnchor="middle">{i + 1}</text>);
    out.push(<text key={`tb${i}`} x={x} y={h - 7} fill={LINE} fillOpacity="0.6" fontSize="8" textAnchor="middle">{i + 1}</text>);
  }
  for (let j = 0; j < rows; j++) {
    const y = 16 + ((h - 32) * (j + 0.5)) / rows;
    const yl = 16 + ((h - 32) * j) / rows;
    const letter = String.fromCharCode(65 + j);
    if (j > 0) {
      out.push(<line key={`rl${j}`} x1={4} y1={yl} x2={16} y2={yl} stroke={LINE} strokeOpacity="0.45" />);
      out.push(<line key={`rr${j}`} x1={w - 16} y1={yl} x2={w - 4} y2={yl} stroke={LINE} strokeOpacity="0.45" />);
    }
    out.push(<text key={`ll${j}`} x={10} y={y + 3} fill={LINE} fillOpacity="0.6" fontSize="8" textAnchor="middle">{letter}</text>);
    out.push(<text key={`lr${j}`} x={w - 10} y={y + 3} fill={LINE} fillOpacity="0.6" fontSize="8" textAnchor="middle">{letter}</text>);
  }
  return <g>{out}</g>;
}

/** 이름 · 값 두 칸 표(주요 요목 등) */
export function Table({ title, rows, keyWidth = 64 }: { title: string; rows: [string, string][]; keyWidth?: number }) {
  return (
    <div className="border border-blueprint-line/50">
      <p className="border-b border-blueprint-line/50 px-2 py-1 font-bold">{title}</p>
      <dl className="grid" style={{ gridTemplateColumns: `${keyWidth}px 1fr` }}>
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="border-b border-r border-blueprint-line/20 px-2 py-0.5 opacity-75">{k}</dt>
            <dd className="border-b border-blueprint-line/20 px-2 py-0.5">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** 개정표 한 줄: [개정 기호, 날짜, 내용] */
export type Revision = [string, string, string];

/** 표제란: 실제 도면 오른쪽 아래 칸 형식(도면명 · 선명 · 시트 번호 · 주기 · 개정표 · 도면번호 · 축척 · 작성) */
export function TitleBlock(props: { title: string; vessel: Vessel; drawingNo: string; sheet: string; notes: string[]; revisions: Revision[]; scale?: string }) {
  // scale 을 안 주면 NTS(축척 없음): 곡선 · 계통도처럼 길이를 재는 그림이 아닌 시트
  const { title, vessel, drawingNo, sheet, notes, revisions, scale = "NTS" } = props;
  return (
    <div className="grid grid-cols-4 border border-blueprint-line/60 text-[10px] leading-tight">
      <div className="col-span-4 border-b border-blueprint-line/40 px-2 py-1">
        <p className="text-[12px] font-extrabold tracking-wide">{title}</p>
        <p className="flex justify-between gap-2 opacity-80">
          <span>{vessel.name} (개념 설계)</span>
          <span className="whitespace-nowrap font-semibold">{sheet}</span>
        </p>
      </div>
      {/* 일반 주기 · 개정표: 실제 도면처럼 무엇이 언제 바뀌었는지 남김 */}
      <div className="col-span-4 border-b border-blueprint-line/40 px-2 py-1 opacity-85">
        <p className="font-bold">주기 NOTES</p>
        {notes.map((n, i) => (
          <p key={n}>
            {i + 1}. {n}
          </p>
        ))}
      </div>
      <div className="col-span-4 border-b border-blueprint-line/40">
        {revisions.map(([rev, date, text]) => (
          <p key={rev} className="flex gap-2 px-2 py-0.5">
            <span className="w-3 font-bold text-blueprint-accent">{rev}</span>
            <span className="opacity-70">{date}</span>
            <span>{text}</span>
          </p>
        ))}
      </div>
      {[
        ["도면번호", drawingNo],
        ["축척", scale],
        ["작성", BRAND.author],
        ["개정", revisions[revisions.length - 1][0]],
      ].map(([k, v]) => (
        <div key={k} className="border-r border-blueprint-line/30 px-1.5 py-1 last:border-r-0">
          <p className="opacity-60">{k}</p>
          <p className="font-semibold">{v}</p>
        </div>
      ))}
      <p className="col-span-4 border-t border-blueprint-line/40 px-2 py-1 text-blueprint-accent">학습용 개념 도면 · 실제 설계 아님</p>
    </div>
  );
}

/** 오른쪽 칸 너비(px). 시트 배치 계산(lib)에서 그림 자리를 뺄 때 같은 값을 씁니다. */
export const SIDE_W = 250;

/**
 * 시트 하나의 틀: 크기 재기 · 모눈 배경 · 테두리 · 오른쪽 칸(표들 + 표제란).
 * render(w, h) 가 그림(svg 안), 그 위에 얹을 HTML(표 등), svg 아래에 깔 것(WebGL 캔버스 — 번호 · 글자가 선 위에 보이게)을 돌려줍니다.
 * 좁은 화면에서는 시트를 줄이지 않고 옆으로 밀어 보게 합니다(표 글자가 읽히도록).
 */
export function SheetFrame(props: {
  vessel: Vessel;
  sheet: SheetId;
  notes: string[];
  revisions: Revision[];
  side?: ReactNode;
  ariaLabel: string;
  className?: string;
  render: (w: number, h: number) => { svg: ReactNode; html?: ReactNode; under?: ReactNode; scale?: string };
}) {
  const { vessel, sheet, notes, revisions, side, ariaLabel, className = "", render } = props;
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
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
  const info = sheetInfo(shipSpec(vessel.slug, vessel.assumed_length_m).drawingNo, sheet);
  const drawn = size ? render(size.w, size.h) : null;
  return (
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
        {size && drawn && (
          <>
            {drawn.under}
            <svg className="absolute inset-0" width={size.w} height={size.h} role="img" aria-label={ariaLabel}>
              <SheetBorder w={size.w} h={size.h} />
              {drawn.svg}
            </svg>
            {drawn.html}
            {/* 표제란(도면번호 · 개정)은 늘 다 보이게 줄지 않고, 자리가 모자라면 위쪽 표가 줄어듭니다 */}
            <div className="absolute bottom-5 right-5 top-5 flex w-[226px] flex-col gap-2 overflow-hidden text-[11px] text-blueprint-line">
              <div className="flex min-h-0 flex-col gap-2 overflow-hidden">{side}</div>
              <div className="mt-auto shrink-0">
                <TitleBlock title={`${info.ko} · ${info.en}`} vessel={vessel} drawingNo={info.no} sheet={info.of} notes={notes} revisions={revisions} scale={drawn.scale} />
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/** 그림 제목(국문 + 영문) — 실제 도면처럼 그림 왼쪽 위에 */
export function ViewTitle({ x, y, ko, en }: { x: number; y: number; ko: string; en: string }) {
  return (
    <text x={x} y={y - 12} fill={LINE} fontSize="11" fontWeight="700" letterSpacing="0.5">
      {ko} <tspan opacity="0.6">{en}</tspan>
    </text>
  );
}

/** 작은 목록 칸(기호 설명 · 장비 목록 등): [기호/번호, 설명] */
export function KeyList({ title, items, cols = 1 }: { title: string; items: [ReactNode, string][]; cols?: 1 | 2 }) {
  return (
    <div className="border border-blueprint-line/50">
      <p className="border-b border-blueprint-line/50 px-2 py-1 font-bold">{title}</p>
      <ul className={`grid gap-x-2 px-2 py-1 text-[10px] leading-snug ${cols === 2 ? "grid-cols-2" : ""}`}>
        {items.map(([k, v], i) => (
          <li key={i} className="flex items-center gap-1.5">
            <span className="flex w-7 shrink-0 justify-center font-bold text-blueprint-accent">{k}</span>
            <span className="truncate">{v}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
