// 도면 시트들이 함께 쓰는 틀: 테두리 · 칸 번호 · 표 · 표제란.
// 실제 도면 세트는 시트마다 테두리 · 표제란 모양이 같아야 한 세트로 읽힙니다. (docs/drawing-research.md)
import type { ReactNode } from "react";
import { BRAND } from "@/lib/brand";
import type { Vessel } from "@/lib/types";

export const LINE = "var(--color-blueprint-line)";
export const ACCENT = "var(--color-blueprint-accent)";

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
export function TitleBlock(props: { title: string; vessel: Vessel; drawingNo: string; sheet: string; notes: string[]; revisions: Revision[] }) {
  const { title, vessel, drawingNo, sheet, notes, revisions } = props;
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
        ["축척", "NTS"],
        ["작성", BRAND.author],
        ["개정", revisions[revisions.length - 1][0]],
      ].map(([k, v]) => (
        <div key={k} className="border-r border-blueprint-line/30 px-1.5 py-1 last:border-r-0">
          <p className="opacity-60">{k}</p>
          <p className="font-semibold">{v}</p>
        </div>
      ))}
      <p className="col-span-4 border-t border-blueprint-line/40 px-2 py-1 text-blueprint-accent">학습용 개념 도면 · 트윈쉽스의 실제 설계가 아닙니다</p>
    </div>
  );
}
