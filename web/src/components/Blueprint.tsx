"use client";

// 개념 도면 — 실제 선박 "일반배치도(GA, General Arrangement)" 형식을 따라 그립니다. (docs/design-references.md)
//   측면도 · 갑판 평면도 · 정면도 + 늑골 번호(FR) + 기준선 BL · 설계 수선 DWL · 중심선 CL + 전장 · 폭 · 깊이 치수선
//   + 구획 번호(안쪽 부품) + 주요 요목표 + 표제란
//   + (v2) 내부 측면도: 수밀격벽(WT BHD) · 구획 · 탱크류 빗금, 구획표, 테두리 칸 번호, 개정표 · 일반 주기 · 축척 막대, 치수 mm
//   참고: San Francisco Bar Pilots GA · Tank Plan(2025 Rev A), NOAA 탱크 표기, FAO 어선 수밀격벽 (docs/design-references.md)
// 선은 쇼룸과 같은 3D 모형에서 뽑으므로 모형과 도면이 항상 일치합니다. 계산은 lib/blueprint.ts.
// compact = 설명 패널 속 작은 미리보기(세 그림만).
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import {
  blueprintCameras,
  blueprintLayout,
  blueprintLines,
  compartments,
  formatMeters,
  formatMm,
  frameStations,
  type Compartment,
  type Part,
  type Rect,
} from "@/lib/blueprint";
import { deckY, keelY, type HullParams } from "@/lib/hullForm";
import { BRAND } from "@/lib/brand";
import { makeShip } from "@/lib/shipLoader";
import { disposeShip, HULLS, shipSpec } from "@/lib/shipModels";
import type { Vessel } from "@/lib/types";

const hex = (token: string, fallback: string) =>
  new THREE.Color(getComputedStyle(document.documentElement).getPropertyValue(token).trim() || fallback).getHex();

type Room = { n: number; text: string; x: number; y: number };
type Sheet = {
  w: number;
  h: number;
  wide: boolean;
  profile: Rect;
  plan: Rect;
  front: Rect;
  // 미터 → 화면 픽셀 변환에 필요한 값
  s: number;
  min: THREE.Vector3;
  max: THREE.Vector3;
  hullX: [number, number];
  frames: { n: number; x: number }[];
  spacing: number;
  rooms: Room[];
  // (넓은 도면만) 내부 측면도 자리 · 수밀격벽 · 구획 · 선체 선형(도면 축척에 맞춘 배율 k)
  inboard?: Rect;
  bulkheads: number[];
  comps: Compartment[];
  hull?: HullParams;
  k: number;
};

export default function Blueprint({ vessel, className = "", compact = false }: { vessel: Vessel; className?: string; compact?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [failed, setFailed] = useState(false);
  const spec = shipSpec(vessel.slug, vessel.assumed_length_m);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      queueMicrotask(() => setFailed(true));
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.position = "absolute";
    renderer.domElement.style.inset = "0";
    el.prepend(renderer.domElement);

    let watch: ResizeObserver | null = null;
    let lines: THREE.Group | null = null;
    let cancelled = false;
    makeShip(vessel).then((ship) => {
      if (cancelled) {
        disposeShip(ship);
        return;
      }
      lines = drawSheet(ship);
    });

    // 도면 선을 만들고, 크기가 바뀔 때마다 세 그림을 다시 그립니다.
    const drawSheet = (ship: THREE.Group) => {
    const { group, box: bounds } = blueprintLines(ship, {
      line: hex("--color-blueprint-line", "#e6f0ff"),
      inner: hex("--color-blueprint-inner", "#7dd3fc"),
      accent: hex("--color-blueprint-accent", "#ff9b5e"),
    });
    // 구획 번호: 이름표가 붙은 부품 자리(이름표 점은 부품 꼭대기 0.3m 위라 조금 내림)
    const roomsWorld = (ship.userData.labels as THREE.Object3D[]).map((a, i) => {
      const p = a.getWorldPosition(new THREE.Vector3());
      return { n: i + 1, text: a.userData.labelText as string, p: p.setY(p.y - 0.45) };
    });
    // 갑판 아래 안쪽 부품(이름표 달린 묶음)의 앞뒤 범위 → 수밀격벽 · 구획(개념)
    const depth = shipSpec(vessel.slug, vessel.assumed_length_m).depth; // 효과 안에서 다시 계산(의존 값은 vessel 하나로)
    // '갑판 아래' 기준 = 선체(곡면) 꼭대기. 수중익 · 추진기처럼 선체보다 아래로 튀어나온 부품이 있어도 흔들리지 않게
    let below = bounds.min.y + depth * 0.85;
    ship.traverse((o) => {
      if (o.userData.hull) below = Math.max(bounds.min.y, new THREE.Box3().setFromObject(o).max.y);
    });
    const parts: Part[] = [];
    ship.traverse((o) => {
      if (!o.userData.label || !o.userData.interior) return;
      const b = new THREE.Box3().setFromObject(o);
      if (!b.isEmpty() && (b.min.y + b.max.y) / 2 < below) parts.push({ name: o.userData.label as string, x0: b.min.x, x1: b.max.x });
    });
    disposeShip(ship);
    const scene = new THREE.Scene();
    scene.add(group);
    const cams = blueprintCameras(bounds);
    const hullL = vessel.assumed_length_m ?? cams.size.L;
    const hull = HULLS[vessel.slug as keyof typeof HULLS] as HullParams | undefined;
    const comp = compartments(parts, hullL, hull?.plan === "round");

    const draw = () => {
      const { clientWidth: w, clientHeight: h } = el;
      if (w === 0 || h === 0) return;
      renderer.setSize(w, h);
      const wide = !compact && w >= 720;
      const frame = compact ? 0 : 22; // 테두리 안쪽 여백(칸 번호 띠 포함)
      const side = wide ? 250 : 0; // 오른쪽 요목표 · 표제란 칸
      const bottom = !compact && !wide ? 64 : 0; // 좁은 화면은 아래에 표제란
      const availW = w - side - frame * 2;
      const availH = h - bottom - frame * 2;
      const pad = compact ? 10 : 34;
      const tt = compact ? 14 : 22;
      let lay = blueprintLayout(availW, availH, cams.size, pad, tt);
      // 넓은 도면: 아래에 내부 측면도 자리를 남기고 세 그림을 다시 배치(축척은 모두 같음)
      const inboardM = depth + 0.3;
      if (wide) lay = blueprintLayout(availW, availH - (inboardM * lay.scale + 64), cams.size, pad, tt);
      const shift = (r: Rect): Rect => ({ ...r, x: r.x + frame, y: r.y + frame });
      const profile = shift(lay.profile);
      const plan = shift(lay.plan);
      const front = shift(lay.front);
      const inboard: Rect | undefined = wide
        ? { x: profile.x, y: Math.max(plan.y + plan.h, front.y + front.h) + 56, w: profile.w, h: inboardM * lay.scale }
        : undefined;

      renderer.setScissorTest(true);
      renderer.clear();
      const views: [Rect, THREE.Camera][] = [
        [profile, cams.profile],
        [plan, cams.plan],
        [front, cams.front],
      ];
      for (const [r, cam] of views) {
        const y = h - (r.y + r.h); // 화면 좌표(위가 0) → 그리기 좌표(아래가 0)
        renderer.setViewport(r.x, y, r.w, r.h);
        renderer.setScissor(r.x, y, r.w, r.h);
        renderer.render(scene, cam);
      }
      renderer.setScissorTest(false);

      const min = bounds.min.clone();
      const max = bounds.max.clone();
      const x0 = -hullL / 2;
      const x1 = hullL / 2;
      setSheet({
        w,
        h,
        wide,
        profile,
        plan,
        front,
        s: lay.scale,
        min,
        max,
        hullX: [x0, x1],
        frames: frameStations(x0, x1).frames,
        spacing: frameStations(x0, x1).spacing,
        inboard,
        bulkheads: comp.bulkheads,
        comps: comp.rooms,
        hull,
        k: hull ? hullL / hull.length : 1,
        rooms: roomsWorld.map((r) => ({ n: r.n, text: r.text, x: r.p.x, y: r.p.y })),
      });
    };
    watch = new ResizeObserver(draw);
    watch.observe(el);
    return group;
    };

    return () => {
      cancelled = true;
      watch?.disconnect();
      if (lines) disposeShip(lines);
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [vessel, compact]);

  return (
    <div
      ref={box}
      className={`relative overflow-hidden bg-blueprint ${className}`}
      style={{
        backgroundImage:
          "linear-gradient(var(--color-blueprint-grid) 1px, transparent 1px), linear-gradient(90deg, var(--color-blueprint-grid) 1px, transparent 1px)",
        backgroundSize: compact ? "16px 16px" : "24px 24px",
      }}
      role="img"
      aria-label={`${vessel.name} 개념 일반배치도: 측면도 · 갑판 평면도 · 정면도`}
    >
      {failed && <p className="p-4 text-sm text-blueprint-line">이 기기에서는 도면을 그릴 수 없어요.</p>}
      {sheet && (compact ? <CompactMarks sheet={sheet} /> : <SheetMarks sheet={sheet} vessel={vessel} spec={spec} />)}
    </div>
  );
}

/** 미터 → 화면 픽셀 */
function projector(sh: Sheet) {
  return {
    px: (x: number) => sh.profile.x + (x - sh.min.x) * sh.s, // 측면도 · 평면도 가로
    py: (y: number) => sh.profile.y + (sh.max.y - y) * sh.s, // 측면도 · 정면도 세로
    pz: (z: number) => sh.plan.y + (z - sh.min.z) * sh.s, // 평면도 세로
    fz: (z: number) => sh.front.x + (sh.max.z - z) * sh.s, // 정면도 가로
  };
}

const LINE = "var(--color-blueprint-line)";
const ACCENT = "var(--color-blueprint-accent)";

function CompactMarks({ sheet }: { sheet: Sheet }) {
  const t = "absolute text-[11px] font-semibold tracking-wide text-blueprint-line/80";
  return (
    <>
      <span className={t} style={{ left: sheet.profile.x, top: sheet.profile.y - 14 }}>
        측면도 · 전장 {formatMeters(sheet.hullX[1] - sheet.hullX[0])}
      </span>
      <span className={t} style={{ left: sheet.plan.x, top: sheet.plan.y - 14 }}>
        평면도 · 폭 {formatMeters(sheet.max.z - sheet.min.z)}
      </span>
      <span className={t} style={{ left: sheet.front.x, top: sheet.front.y - 14 }}>
        정면도
      </span>
    </>
  );
}

function SheetMarks({ sheet, vessel, spec }: { sheet: Sheet; vessel: Vessel; spec: ReturnType<typeof shipSpec> }) {
  const { px, py, pz, fz } = projector(sheet);
  const [x0, x1] = sheet.hullX;
  const L = x1 - x0;
  const B = sheet.max.z - sheet.min.z;
  const blY = py(-spec.draft);
  const dwlY = py(0);
  const every = sheet.frames.length > 30 ? 5 : 2;
  const tiny = 9.5;
  const dimY = sheet.plan.y + sheet.plan.h + 18;
  const bX = sheet.plan.x + sheet.plan.w + 16;
  const dX = sheet.front.x + sheet.front.w + 14; // 정면도 오른쪽(측면도와 겹치지 않게)
  const title = (r: Rect, ko: string, en: string) => (
    <text x={r.x} y={r.y - 8} fill={LINE} fontSize="11" fontWeight="700" letterSpacing="0.5">
      {ko} <tspan opacity="0.6">{en}</tspan>
    </text>
  );
  const rows: [string, string][] = [
    ["전장 LOA", `${formatMeters(L)} (가정)`],
    ["형폭 B", `${formatMeters(vessel.assumed_beam_m ?? B)} (가정)`],
    ["깊이 D", `${formatMeters(spec.depth)} (가정)`],
    ["흘수 T", `${formatMeters(spec.draft)} (가정)`],
    ["선형", spec.hull],
    ["추진", spec.propulsion],
  ];
  return (
    <>
      <svg className="pointer-events-none absolute inset-0" width={sheet.w} height={sheet.h} aria-hidden="true">
        <defs>
          <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0,1 L9,5 L0,9" fill="none" stroke={LINE} strokeWidth="1.4" />
          </marker>
          <pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="6" stroke={LINE} strokeOpacity="0.45" strokeWidth="1" />
          </pattern>
        </defs>
        {/* 도면 테두리(이중선) + 칸 번호 띠: 실제 도면처럼 가로 1–8, 세로 A–D 로 위치를 말할 수 있게 */}
        <rect x="4" y="4" width={sheet.w - 8} height={sheet.h - 8} fill="none" stroke={LINE} strokeOpacity="0.55" strokeWidth="1.5" />
        <rect x="16" y="16" width={sheet.w - 32} height={sheet.h - 32} fill="none" stroke={LINE} strokeOpacity="0.45" />
        <ZoneMarks w={sheet.w} h={sheet.h} />

        {title(sheet.profile, "측면도", "OUTBOARD PROFILE")}
        {title(sheet.plan, "갑판 평면도", "DECK PLAN")}
        {title(sheet.front, "정면도", "FRONT VIEW")}

        {/* 기준선 BL · 설계 수선 DWL */}
        <line x1={px(x0) - 10} y1={blY} x2={px(x1) + 10} y2={blY} stroke={LINE} strokeWidth="1" />
        <text x={px(x0) - 12} y={blY + 3} fill={LINE} fontSize={tiny} textAnchor="end">BL</text>
        <text x={px(x1) + 12} y={dwlY + 3} fill={ACCENT} fontSize={tiny}>DWL</text>
        <text x={sheet.plan.x - 6} y={pz(0) + 3} fill={ACCENT} fontSize={tiny} textAnchor="end">CL</text>
        {/* 평면도 중심선(일점쇄선) */}
        <line x1={px(x0) - 8} y1={pz(0)} x2={px(x1) + 8} y2={pz(0)} stroke={ACCENT} strokeOpacity="0.8" strokeDasharray="10 3 2 3" />

        {/* 늑골 번호(FR): 기준선 아래 눈금 */}
        {sheet.frames.map((f) => {
          const major = f.n % every === 0;
          return (
            <g key={f.n}>
              <line x1={px(f.x)} y1={blY} x2={px(f.x)} y2={blY + (major ? 7 : 4)} stroke={LINE} strokeOpacity="0.8" />
              {major && (
                <text x={px(f.x)} y={blY + 17} fill={LINE} fillOpacity="0.75" fontSize="8.5" textAnchor="middle">
                  {f.n === 0 ? "FR0" : f.n}
                </text>
              )}
            </g>
          );
        })}

        {/* 치수선: 전장(평면도 아래) · 폭(평면도 오른쪽) · 깊이(정면도 왼쪽) */}
        <g stroke={LINE} strokeWidth="0.9">
          <line x1={px(x0)} y1={sheet.plan.y + sheet.plan.h + 4} x2={px(x0)} y2={dimY + 4} />
          <line x1={px(x1)} y1={sheet.plan.y + sheet.plan.h + 4} x2={px(x1)} y2={dimY + 4} />
          <line x1={px(x0)} y1={dimY} x2={px(x1)} y2={dimY} markerStart="url(#arrow)" markerEnd="url(#arrow)" />
          <line x1={bX} y1={pz(sheet.min.z)} x2={bX} y2={pz(sheet.max.z)} markerStart="url(#arrow)" markerEnd="url(#arrow)" />
          <line x1={dX} y1={py(-spec.draft)} x2={dX} y2={py(spec.depth - spec.draft)} markerStart="url(#arrow)" markerEnd="url(#arrow)" />
        </g>
        <text x={(px(x0) + px(x1)) / 2} y={dimY - 4} fill={LINE} fontSize="10" textAnchor="middle">
          LOA {formatMm(L)}
        </text>
        <text x={bX + 6} y={(pz(sheet.min.z) + pz(sheet.max.z)) / 2 + 3} fill={LINE} fontSize="10">
          B {formatMm(B)}
        </text>
        <text x={dX + 6} y={(py(-spec.draft) + py(spec.depth - spec.draft)) / 2 + 3} fill={LINE} fontSize="10">
          D {formatMm(spec.depth)}
        </text>
        {/* 정면도 중심선 */}
        <line x1={fz(0)} y1={sheet.front.y - 4} x2={fz(0)} y2={sheet.front.y + sheet.front.h + 4} stroke={ACCENT} strokeDasharray="6 3 1 3" strokeOpacity="0.8" />

        {/* 구획 번호 */}
        {sheet.rooms.map((r) => (
          <g key={r.n}>
            <circle cx={px(r.x)} cy={py(r.y)} r="7.5" fill="var(--color-blueprint)" stroke={ACCENT} strokeWidth="1.2" />
            <text x={px(r.x)} y={py(r.y) + 3.2} fill={ACCENT} fontSize="9" fontWeight="700" textAnchor="middle">
              {r.n}
            </text>
          </g>
        ))}

        {sheet.inboard && sheet.hull && <Inboard sheet={sheet} px={px} />}
      </svg>

      {/* 오른쪽 칸: 주요 요목 · 구획 목록 · 표제란 (좁은 화면은 아래 표제란만) */}
      {sheet.wide ? (
        <div className="absolute bottom-5 right-5 top-5 flex w-[226px] flex-col gap-3 text-[11px] text-blueprint-line">
          <Table title="주요 요목 PRINCIPAL PARTICULARS" rows={rows} />
          {sheet.inboard && <CompartmentTable sheet={sheet} />}
          <div className="border border-blueprint-line/50">
            <p className="border-b border-blueprint-line/50 px-2 py-1 font-bold">구획 · 장비 ROOMS &amp; EQUIPMENT</p>
            <ol className="space-y-0.5 px-2 py-1.5">
              {sheet.rooms.map((r) => (
                <li key={r.n} className="flex gap-2">
                  <span className="w-4 text-right font-bold text-blueprint-accent">{r.n}</span>
                  {r.text}
                </li>
              ))}
            </ol>
          </div>
          <div className="mt-auto">
            <TitleBlock vessel={vessel} drawingNo={spec.drawingNo} />
          </div>
        </div>
      ) : (
        <div className="absolute inset-x-5 bottom-5 text-[11px] text-blueprint-line">
          <TitleBlock vessel={vessel} drawingNo={spec.drawingNo} />
        </div>
      )}
    </>
  );
}

function Table({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <div className="border border-blueprint-line/50">
      <p className="border-b border-blueprint-line/50 px-2 py-1 font-bold">{title}</p>
      <dl className="grid grid-cols-[64px_1fr]">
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

/** 개정표: [개정 기호, 날짜, 내용] */
const REVISIONS: [string, string, string][] = [
  ["A", "2026-12-01", "최초 작성(3면도 · 요목 · 표제란)"],
  ["B", "2026-12-02", "내부 측면도 · 수밀격벽 · 구획표 추가"],
];

/** 표제란: 실제 도면 오른쪽 아래 칸 형식(도면명 · 선명 · 도면번호 · 축척 · 작성 · 날짜 · 개정) */
function TitleBlock({ vessel, drawingNo }: { vessel: Vessel; drawingNo: string }) {
  return (
    <div className="grid grid-cols-4 border border-blueprint-line/60 text-[10px] leading-tight">
      <div className="col-span-4 border-b border-blueprint-line/40 px-2 py-1">
        <p className="text-[12px] font-extrabold tracking-wide">일반배치도 · GENERAL ARRANGEMENT</p>
        <p className="opacity-80">{vessel.name} (개념 설계)</p>
      </div>
      {/* 일반 주기 · 개정표: 실제 도면처럼 무엇이 언제 바뀌었는지 남김 */}
      <div className="col-span-4 border-b border-blueprint-line/40 px-2 py-1 opacity-85">
        <p className="font-bold">주기 NOTES</p>
        <p>1. 치수선 mm, 요목표 m · 모두 가정 값</p>
        <p>2. 수밀격벽 · 구획은 안쪽 부품 위치로 정한 개념 배치</p>
      </div>
      <div className="col-span-4 border-b border-blueprint-line/40">
        {REVISIONS.map(([rev, date, text]) => (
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
        ["개정", REVISIONS[REVISIONS.length - 1][0]],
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

/** 테두리 칸 번호: 가로 1–8(위 · 아래 띠), 세로 A–D(왼쪽 · 오른쪽 띠). 실제 도면에서 "C-5 칸" 처럼 위치를 말할 때 씁니다. */
function ZoneMarks({ w, h }: { w: number; h: number }) {
  const cols = 8;
  const rows = 4;
  const out: React.ReactNode[] = [];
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

/**
 * 내부 측면도(INBOARD PROFILE): 선체 중심선에서 자른 단면(선형 공식으로 그림) + 수밀격벽 + 구획 이름.
 * 배터리 · 연료전지 · 탱크 · 수조 같은 탱크류는 빗금. 가로는 위 측면도와 같은 자리(px)라 늑골 번호가 위아래로 맞습니다.
 */
function Inboard({ sheet, px }: { sheet: Sheet; px: (x: number) => number }) {
  const r = sheet.inboard!;
  const hull = sheet.hull!;
  const k = sheet.k;
  const [x0, x1] = sheet.hullX;
  const L = x1 - x0;
  const sOf = (x: number) => (x - x0) / L;
  const keel = (x: number) => keelY(hull, sOf(x)) * k;
  const deck = (x: number) => deckY(hull, sOf(x)) * k;
  const top = Math.max(...Array.from({ length: 21 }, (_, i) => deck(x0 + (L * i) / 20)));
  const iy = (y: number) => r.y + (top - y) * sheet.s;
  const N = 48;
  const xs = Array.from({ length: N + 1 }, (_, i) => x0 + (L * i) / N);
  const outline = [...xs.map((x) => `${px(x)},${iy(deck(x))}`), ...[...xs].reverse().map((x) => `${px(x)},${iy(keel(x))}`)].join(" ");
  // 구획 하나의 단면 다각형(갑판선 ~ 용골선)
  const region = (a: number, b: number) => {
    const seg = Array.from({ length: 9 }, (_, i) => a + ((b - a) * i) / 8);
    return [...seg.map((x) => `${px(x)},${iy(deck(x))}`), ...[...seg].reverse().map((x) => `${px(x)},${iy(keel(x))}`)].join(" ");
  };
  const frameNo = (x: number) => Math.round((x - x0) / sheet.spacing);
  const blY = iy(Math.min(...xs.map(keel)));
  return (
    <g>
      <text x={r.x} y={r.y - 22} fill={LINE} fontSize="11" fontWeight="700" letterSpacing="0.5">
        내부 측면도 <tspan opacity="0.6">INBOARD PROFILE · 선체 중심 단면(개념)</tspan>
      </text>
      {/* 탱크류 빗금 · 빈 공간 옅게 */}
      {sheet.comps.map((c) =>
        c.kind === "tank" ? (
          <polygon key={`f${c.x0}`} points={region(c.x0, c.x1)} fill="url(#hatch)" />
        ) : c.kind === "void" || c.kind === "peak" ? (
          <polygon key={`f${c.x0}`} points={region(c.x0, c.x1)} fill={LINE} fillOpacity="0.05" />
        ) : null,
      )}
      <polygon points={outline} fill="none" stroke={LINE} strokeWidth="1.6" />
      {/* 기준선 · 설계 수선 */}
      <line x1={px(x0) - 10} y1={blY} x2={px(x1) + 10} y2={blY} stroke={LINE} strokeWidth="0.9" />
      <text x={px(x0) - 12} y={blY + 3} fill={LINE} fontSize="9" textAnchor="end">BL</text>
      <line x1={px(x0) - 6} y1={iy(0)} x2={px(x1) + 6} y2={iy(0)} stroke={ACCENT} strokeDasharray="8 4" strokeOpacity="0.85" />
      <text x={px(x1) + 10} y={iy(0) + 3} fill={ACCENT} fontSize="9">DWL</text>
      {/* 수밀격벽: 굵은 선 + 늑골 번호 */}
      {sheet.bulkheads.map((bx) => (
        <g key={`b${bx}`}>
          <line x1={px(bx)} y1={iy(keel(bx))} x2={px(bx)} y2={iy(deck(bx))} stroke={LINE} strokeWidth="2.6" />
          <text x={px(bx)} y={iy(deck(bx)) - 5} fill={ACCENT} fontSize="8.5" fontWeight="700" textAnchor="middle">
            WT BHD FR{frameNo(bx)}
          </text>
        </g>
      ))}
      {/* 구획 이름(좁은 칸은 번호만) */}
      {sheet.comps.map((c, i) => {
        const cx = (c.x0 + c.x1) / 2;
        const wide = (c.x1 - c.x0) * sheet.s > 64;
        return (
          <text key={`t${c.x0}`} x={px(cx)} y={iy((deck(cx) + keel(cx)) / 2) + 3} fill={LINE} fontSize="9" fontWeight="600" textAnchor="middle">
            {wide ? c.name : `C${i + 1}`}
          </text>
        );
      })}
      <ScaleBar x={r.x} y={r.y + r.h + 22} s={sheet.s} L={L} />
    </g>
  );
}

/** 축척 막대: 화면 크기에 따라 축척이 바뀌므로(NTS) 길이를 막대로 보여 줍니다. */
function ScaleBar({ x, y, s, L }: { x: number; y: number; s: number; L: number }) {
  const unit = L > 12 ? 2 : 1;
  const n = 5;
  return (
    <g>
      {Array.from({ length: n }, (_, i) => (
        <rect key={i} x={x + i * unit * s} y={y} width={unit * s} height={5} fill={i % 2 === 0 ? LINE : "none"} fillOpacity="0.7" stroke={LINE} strokeWidth="0.8" />
      ))}
      {Array.from({ length: n + 1 }, (_, i) => (
        <text key={`n${i}`} x={x + i * unit * s} y={y + 15} fill={LINE} fontSize="8" textAnchor="middle">
          {i * unit}
        </text>
      ))}
      <text x={x + n * unit * s + 10} y={y + 6} fill={LINE} fontSize="8.5">m · 축척 막대(NTS)</text>
    </g>
  );
}

/** 구획표: 구획 이름 · 늑골 범위 · 길이(개념) */
function CompartmentTable({ sheet }: { sheet: Sheet }) {
  const [x0] = sheet.hullX;
  const fr = (x: number) => Math.round((x - x0) / sheet.spacing);
  return (
    <div className="border border-blueprint-line/50">
      <p className="border-b border-blueprint-line/50 px-2 py-1 font-bold">구획 COMPARTMENTS</p>
      <table className="w-full text-[10px]">
        <tbody>
          {sheet.comps.map((c, i) => (
            <tr key={c.x0} className="border-b border-blueprint-line/20 last:border-b-0">
              <td className="w-7 px-1.5 py-0.5 font-bold text-blueprint-accent">C{i + 1}</td>
              <td className="py-0.5 pr-1 leading-tight">{c.name}</td>
              <td className="whitespace-nowrap px-1.5 py-0.5 text-right opacity-75">
                FR{fr(c.x0)}–{fr(c.x1)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}