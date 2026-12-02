"use client";

// 안전 배치도 시트(SAFETY PLAN): 주갑판 평면(흐리게) 위에 구명 · 소방 설비, 항해등, 탈출로 · 집합 장소 기호.
// 기호는 IMO A.952(23) 안전 기호의 색 약속(구명 초록 · 소방 빨강)을 따라 단순하게 다시 그렸습니다(원본 그림을 옮기지 않음).
// 배치는 lib/safetyPlan.ts 의 규칙으로 정한 개념 배치입니다.
import { useMemo } from "react";
import { FIRE, KeyList, LIFE, LINE, SheetFrame, SIDE_W, ViewTitle } from "@/components/sheetParts";
import { PlanCanvas, useShipScene } from "@/components/PlanCanvas";
import { gridLayout } from "@/lib/blueprint";
import { DECK_CUT } from "@/lib/deckPlans";
import type { HullParams } from "@/lib/hullForm";
import { scaleHull } from "@/lib/linesPlan";
import { countKinds, SAFETY_KINDS, safetyPlan, type SafetyKind } from "@/lib/safetyPlan";
import { HULLS } from "@/lib/shipModels";
import type { Vessel } from "@/lib/types";

export default function SafetyPlan({ vessel, className = "" }: { vessel: Vessel; className?: string }) {
  const scene = useShipScene(vessel);
  const base = HULLS[vessel.slug as keyof typeof HULLS] as HullParams | undefined;
  const lengthM = vessel.assumed_length_m;
  const manned = vessel.slug !== "debris_drone"; // 무인선은 사람이 타지 않음
  const plan = useMemo(() => {
    if (!base || !scene || scene === "failed") return null;
    return safetyPlan(scaleHull(base, (lengthM ?? base.length) / base.length), scene.parts, manned);
  }, [base, scene, lengthM, manned]);

  if (!base || scene === "failed") return <p className={`bg-blueprint p-4 text-sm text-blueprint-line ${className}`}>이 배는 안전 배치도를 그릴 수 없어요.</p>;
  if (!plan || !scene) {
    return (
      <div role="status" className={`flex items-center justify-center bg-blueprint text-xs text-blueprint-line/80 ${className}`}>
        배 모형을 불러오는 중이에요...
      </div>
    );
  }
  const counts = countKinds(plan.items);
  const legend = (group: "life" | "fire" | "nav") =>
    [...counts.entries()]
      .filter(([k]) => SAFETY_KINDS[k].group === group)
      .map(([k, n]) => [
        <svg key={k} width="24" height="20" aria-hidden="true">
          <SafetySym kind={k} x={12} y={10} r={8} />
        </svg>,
        `${SAFETY_KINDS[k].ko} × ${n}`,
      ]) as [React.ReactNode, string][];
  const size = scene.box.max.clone().sub(scene.box.min);

  return (
    <SheetFrame
      vessel={vessel}
      sheet="safety"
      className={className}
      ariaLabel={`${vessel.name} 개념 안전 배치도`}
      notes={[
        "배치 원칙만 따른 개념 배치 · 수량 · 위치는 가정(법정 요건 검토 아님)",
        "기호는 IMO A.952 색 약속을 따라 단순화(구명 초록 · 소방 빨강)",
        ...(manned ? ["탈출로: 객실 · 조타 위치 → 집합 장소"] : ["무인선: 사람용 구명 설비 없음, 원격 비상 정지"]),
      ]}
      revisions={[["A", "2026-12-02", "최초 작성(구명 · 소방 · 항해등)"]]}
      side={
        <>
          {manned && <KeyList title="구명 LIFE-SAVING" items={legend("life")} />}
          <KeyList title="소방 · 위험 FIRE" items={legend("fire")} />
          <KeyList title="항해등 NAVIGATION LIGHTS" items={legend("nav")} />
        </>
      }
      render={(w, h) => {
        const frame = 22;
        const area = { x: frame + 50, y: frame + 20, w: w - SIDE_W - frame * 2 - 80, h: h - frame * 2 - 70 };
        const { s, rects } = gridLayout(area, size.x, size.z, 1, 34, 0);
        const r = rects[0];
        const px = (x: number) => r.x + (x - scene.box.min.x) * s;
        const pz = (z: number) => r.y + (z - scene.box.min.z) * s;
        const sym = Math.max(8, Math.min(13, s * 0.35));
        return {
          under: <PlanCanvas scene={scene} w={w} h={h} views={[{ rect: r, cut: scene.deckY + DECK_CUT }]} fade={0.45} />,
          svg: (
            <g>
              <defs>
                <marker id="route-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
                  <path d="M0,1 L9,5 L0,9" fill="none" stroke={LIFE} strokeWidth="1.6" />
                </marker>
              </defs>
              <ViewTitle x={r.x} y={r.y} ko="안전 배치도 · 주갑판" en="SAFETY PLAN · MAIN DECK" />
              <text x={r.x + r.w} y={r.y - 12} fill={LINE} fontSize="9" textAnchor="end" opacity="0.75">
                ← 선미 AFT · 선수 FWD →  (위 = 좌현 P, 아래 = 우현 S)
              </text>
              {/* 탈출로 */}
              {plan.routes.map((route, i) => (
                <polyline key={i} points={route.map((p) => `${px(p.x)},${pz(p.z)}`).join(" ")} fill="none" stroke={LIFE} strokeWidth="1.6" strokeDasharray="7 4" markerEnd="url(#route-arrow)" />
              ))}
              {plan.items.map((it, i) => (
                <SafetySym key={i} kind={it.kind} x={px(it.x)} y={pz(it.z)} r={sym} />
              ))}
            </g>
          ),
        };
      }}
    />
  );
}

/** 안전 기호(단순화). 구명 = 초록 바탕, 소방 = 빨강 바탕, 항해등 = 그 색의 점 */
function SafetySym({ kind, x, y, r }: { kind: SafetyKind; x: number; y: number; r: number }) {
  const group = SAFETY_KINDS[kind].group;
  const color = group === "life" ? LIFE : FIRE;
  const box = (label: string, round = 2) => (
    <g>
      <rect x={x - r} y={y - r} width={2 * r} height={2 * r} rx={round} fill={color} />
      <text x={x} y={y + r * 0.38} fill="var(--color-blueprint)" fontSize={r * 0.95} fontWeight="800" textAnchor="middle">
        {label}
      </text>
    </g>
  );
  switch (kind) {
    case "lifebuoy":
      return (
        <g>
          <circle cx={x} cy={y} r={r} fill={LIFE} />
          <circle cx={x} cy={y} r={r * 0.45} fill="var(--color-blueprint)" />
          {[45, 135, 225, 315].map((a) => (
            <line key={a} x1={x + Math.cos((a * Math.PI) / 180) * r * 0.45} y1={y + Math.sin((a * Math.PI) / 180) * r * 0.45} x2={x + Math.cos((a * Math.PI) / 180) * r} y2={y + Math.sin((a * Math.PI) / 180) * r} stroke="var(--color-blueprint)" strokeWidth="1.5" />
          ))}
        </g>
      );
    case "liferaft":
      return box("LR", r * 0.6);
    case "lifejacket":
      return box("LJ");
    case "muster":
      return box("MS");
    case "firstaid":
      return (
        <g>
          <rect x={x - r} y={y - r} width={2 * r} height={2 * r} rx="2" fill={LIFE} />
          <path d={`M${x - r * 0.18},${y - r * 0.6} h${r * 0.36} v${r * 0.42} h${r * 0.42} v${r * 0.36} h${-r * 0.42} v${r * 0.42} h${-r * 0.36} v${-r * 0.42} h${-r * 0.42} v${-r * 0.36} h${r * 0.42} Z`} fill="var(--color-blueprint)" />
        </g>
      );
    case "extinguisher":
      return box("FE");
    case "fixed":
      return box("FX");
    case "gas":
      return (
        <g>
          <path d={`M${x},${y - r} L${x + r},${y} L${x},${y + r} L${x - r},${y} Z`} fill={FIRE} />
          <text x={x} y={y + r * 0.35} fill="var(--color-blueprint)" fontSize={r * 0.9} fontWeight="800" textAnchor="middle">
            G
          </text>
        </g>
      );
    case "estop":
      return (
        <g>
          <circle cx={x} cy={y} r={r} fill={FIRE} />
          <circle cx={x} cy={y} r={r * 0.5} fill="none" stroke="var(--color-blueprint)" strokeWidth="1.6" />
        </g>
      );
    default: {
      // 항해등: 색 점 + 테두리
      const fill = kind === "nav-port" ? FIRE : kind === "nav-stbd" ? LIFE : LINE;
      return (
        <g>
          <circle cx={x} cy={y} r={r * 0.55} fill={fill} stroke="var(--color-blueprint)" strokeWidth="1.5" />
          <circle cx={x} cy={y} r={r * 0.85} fill="none" stroke={fill} strokeOpacity="0.7" strokeDasharray="2 2" />
        </g>
      );
    }
  }
}
