"use client";

// 개념 도면 — 실제 선박 "일반배치도(GA, General Arrangement)" 형식을 따라 그립니다. (docs/design-references.md)
//   측면도 · 갑판 평면도 · 정면도 + 늑골 번호(FR) + 기준선 BL · 설계 수선 DWL · 중심선 CL + 전장 · 폭 · 깊이 치수선
//   + 구획 번호(안쪽 부품) + 주요 요목표 + 표제란
// 선은 쇼룸과 같은 3D 모형에서 뽑으므로 모형과 도면이 항상 일치합니다. 계산은 lib/blueprint.ts.
// compact = 설명 패널 속 작은 미리보기(세 그림만).
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { blueprintCameras, blueprintLayout, blueprintLines, formatMeters, frameStations, type Rect } from "@/lib/blueprint";
import { BRAND } from "@/lib/brand";
import { makeShip } from "@/lib/shipLoader";
import { disposeShip, shipSpec } from "@/lib/shipModels";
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
  rooms: Room[];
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
    disposeShip(ship);
    const scene = new THREE.Scene();
    scene.add(group);
    const cams = blueprintCameras(bounds);
    const hullL = vessel.assumed_length_m ?? cams.size.L;

    const draw = () => {
      const { clientWidth: w, clientHeight: h } = el;
      if (w === 0 || h === 0) return;
      renderer.setSize(w, h);
      const wide = !compact && w >= 720;
      const frame = compact ? 0 : 18; // 테두리 안쪽 여백
      const side = wide ? 250 : 0; // 오른쪽 요목표 · 표제란 칸
      const bottom = !compact && !wide ? 64 : 0; // 좁은 화면은 아래에 표제란
      const lay = blueprintLayout(w - side - frame * 2, h - bottom - frame * 2, cams.size, compact ? 10 : 34, compact ? 14 : 22);
      const shift = (r: Rect): Rect => ({ ...r, x: r.x + frame, y: r.y + frame });
      const profile = shift(lay.profile);
      const plan = shift(lay.plan);
      const front = shift(lay.front);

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
        </defs>
        {/* 도면 테두리(이중선) */}
        <rect x="6" y="6" width={sheet.w - 12} height={sheet.h - 12} fill="none" stroke={LINE} strokeOpacity="0.55" strokeWidth="1.5" />
        <rect x="10" y="10" width={sheet.w - 20} height={sheet.h - 20} fill="none" stroke={LINE} strokeOpacity="0.3" />

        {title(sheet.profile, "측면도", "OUTBOARD PROFILE")}
        {title(sheet.plan, "갑판 평면도", "DECK PLAN")}
        {title(sheet.front, "정면도", "FRONT VIEW")}

        {/* 기준선 BL · 설계 수선 DWL */}
        <line x1={px(x0) - 10} y1={blY} x2={px(x1) + 10} y2={blY} stroke={LINE} strokeWidth="1" />
        <text x={px(x0) - 12} y={blY + 3} fill={LINE} fontSize={tiny} textAnchor="end">BL</text>
        <text x={px(x1) + 12} y={dwlY + 3} fill={ACCENT} fontSize={tiny}>DWL</text>
        <text x={sheet.plan.x - 6} y={pz(0) + 3} fill={ACCENT} fontSize={tiny} textAnchor="end">CL</text>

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
          LOA {formatMeters(L)}
        </text>
        <text x={bX + 6} y={(pz(sheet.min.z) + pz(sheet.max.z)) / 2 + 3} fill={LINE} fontSize="10">
          B {formatMeters(B)}
        </text>
        <text x={dX + 6} y={(py(-spec.draft) + py(spec.depth - spec.draft)) / 2 + 3} fill={LINE} fontSize="10">
          D {formatMeters(spec.depth)}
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
      </svg>

      {/* 오른쪽 칸: 주요 요목 · 구획 목록 · 표제란 (좁은 화면은 아래 표제란만) */}
      {sheet.wide ? (
        <div className="absolute bottom-5 right-5 top-5 flex w-[226px] flex-col gap-3 text-[11px] text-blueprint-line">
          <Table title="주요 요목 PRINCIPAL PARTICULARS" rows={rows} />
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

/** 표제란: 실제 도면 오른쪽 아래 칸 형식(도면명 · 선명 · 도면번호 · 축척 · 작성 · 날짜 · 개정) */
function TitleBlock({ vessel, drawingNo }: { vessel: Vessel; drawingNo: string }) {
  return (
    <div className="grid grid-cols-4 border border-blueprint-line/60 text-[10px] leading-tight">
      <div className="col-span-4 border-b border-blueprint-line/40 px-2 py-1">
        <p className="text-[12px] font-extrabold tracking-wide">일반배치도 · GENERAL ARRANGEMENT</p>
        <p className="opacity-80">{vessel.name} (개념 설계)</p>
      </div>
      {[
        ["도면번호", drawingNo],
        ["축척", "NTS"],
        ["작성", BRAND.author],
        ["개정", "A · 2026-12-01"],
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
