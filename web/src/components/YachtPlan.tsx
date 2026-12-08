// 전기 레저관광선 배치도(GA) 세 장: 위층 · 주갑판 · 선체. 계산은 lib/yachtPlan, 여기서는 SVG 로 그리기만 합니다.
// 현업 판매 · 상담 자료의 '배치 옵션' 도면처럼: 가운데선(CL) · 위치 눈금(스테이션) · 축척 막대 · 뱃머리 방향 · 표제란.
// 좁은 화면에서는 도면을 줄이지 않고 옆으로 밀어 보게 합니다(글자가 읽히도록 — 쇼룸 도면 시트와 같은 방식).
import { useId } from "react";
import { ACCENT, LINE } from "@/components/sheetParts";
import { BRAND, YACHT } from "@/lib/brand";
import { VESSEL, type YachtChoice } from "@/lib/yacht";
import { layoutSummary, ZONE_TOKENS, type ZoneKind } from "@/lib/yachtLayout";
import { PLAN_BOUNDS, STATIONS, yachtPlans, type Plan, type Prim, type Style } from "@/lib/yachtPlan";

const B = PLAN_BOUNDS;
const W = B.x1 - B.x0;
const H = B.z1 - B.z0;

function strokeOf(style: Style, arrowId: string) {
  switch (style) {
    case "hull":
      return { stroke: LINE, strokeOpacity: 0.5, strokeWidth: 1.1 };
    case "wall":
      return { stroke: LINE, strokeWidth: 1.5 };
    case "dash":
      return { stroke: LINE, strokeOpacity: 0.6, strokeWidth: 0.9, strokeDasharray: "5 4" };
    case "arrow":
      return { stroke: ACCENT, strokeWidth: 1.3, markerEnd: `url(#${arrowId})` };
    default:
      return { stroke: LINE, strokeOpacity: 0.85, strokeWidth: 0.8 };
  }
}

function Shape({ p, arrowId }: { p: Prim; arrowId: string }) {
  if (p.t === "text") {
    return (
      <text x={p.x} y={p.z} fontSize={p.size ?? 0.3} textAnchor="middle" fill={LINE} fillOpacity={p.minor ? 0.75 : 1} fontWeight={p.minor ? 400 : 700}>
        {p.text}
      </text>
    );
  }
  if (p.style.startsWith("fill:")) {
    const kind = p.style.slice(5) as ZoneKind;
    const pts = p.t === "poly" ? p.pts.map(([x, z]) => `${x},${z}`).join(" ") : "";
    return <polygon points={pts} fill={`var(${ZONE_TOKENS[kind]})`} fillOpacity={0.22} />;
  }
  const s = { ...strokeOf(p.style, arrowId), fill: "none", vectorEffect: "non-scaling-stroke" as const };
  if (p.t === "circle") return <circle cx={p.x} cy={p.z} r={p.r} {...s} />;
  const pts = p.pts.map(([x, z]) => `${x},${z}`).join(" ");
  return p.closed ? <polygon points={pts} {...s} /> : <polyline points={pts} {...s} />;
}

function Sheet({ plan, no }: { plan: Plan; no: number }) {
  const arrowId = `${useId().replace(/:/g, "")}-arrow`;
  const ticks = STATIONS;
  return (
    <figure className="rounded-card border border-blueprint-line/30 bg-blueprint p-3 text-blueprint-line">
      <figcaption className="flex items-baseline justify-between gap-3 border-b border-blueprint-line/30 pb-2">
        <span className="text-sm font-extrabold tracking-wide">
          {no}. {plan.ko}
        </span>
        <span className="font-mono text-[10px] tracking-[0.12em] opacity-70">{plan.en}</span>
      </figcaption>
      <div className="no-scrollbar mt-2 overflow-x-auto">
        <svg viewBox={`${B.x0} ${B.z0} ${W} ${H}`} className="block w-full min-w-[720px]" role="img" aria-label={`${plan.ko} 배치도`}>
          <defs>
            <marker id={arrowId} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" fill={ACCENT} />
            </marker>
          </defs>
          {/* 가운데선(CL): 일점쇄선 */}
          <line x1={B.x0 + 0.6} y1={0} x2={B.x1 - 0.4} y2={0} stroke={ACCENT} strokeOpacity={0.6} strokeWidth={0.8} strokeDasharray="14 4 2 4" vectorEffect="non-scaling-stroke" />
          <text x={B.x0 + 0.2} y={0.1} fontSize={0.28} fill={ACCENT}>
            CL
          </text>
          {/* 위치 눈금: 스테이션 0(선미) ~ 10(선수) */}
          {ticks.map((t) => (
            <g key={t.n}>
              <line x1={t.x} y1={B.z0 + 0.15} x2={t.x} y2={B.z0 + 0.45} stroke={LINE} strokeOpacity={0.6} vectorEffect="non-scaling-stroke" />
              <text x={t.x} y={B.z0 + 0.75} fontSize={0.22} textAnchor="middle" fill={LINE} fillOpacity={0.7}>
                {t.n}
              </text>
            </g>
          ))}
          {plan.prims.map((p, i) => (
            <Shape key={i} p={p} arrowId={arrowId} />
          ))}
          {/* 뱃머리 방향 */}
          <line x1={B.x1 - 1.6} y1={B.z0 + 0.5} x2={B.x1 - 0.5} y2={B.z0 + 0.5} stroke={ACCENT} strokeWidth={1.3} markerEnd={`url(#${arrowId})`} vectorEffect="non-scaling-stroke" />
          <text x={B.x1 - 1.05} y={B.z0 + 0.95} fontSize={0.24} textAnchor="middle" fill={ACCENT}>
            FWD
          </text>
          {/* 축척 막대 0–5 m */}
          <g transform={`translate(${B.x0 + 0.6} ${B.z1 - 0.55})`}>
            {[0, 1, 2, 3, 4].map((i) => (
              <rect key={i} x={i} y={0} width={1} height={0.14} fill={i % 2 ? "none" : LINE} fillOpacity={0.7} stroke={LINE} strokeOpacity={0.7} vectorEffect="non-scaling-stroke" />
            ))}
            <text x={0} y={0.42} fontSize={0.2} fill={LINE}>
              0
            </text>
            <text x={5} y={0.42} fontSize={0.2} fill={LINE} textAnchor="middle">
              5 m
            </text>
          </g>
        </svg>
      </div>
    </figure>
  );
}

export function YachtPlan({ choice }: { choice: YachtChoice }) {
  const plans = yachtPlans(choice);
  return (
    <div className="space-y-4">
      <p className="text-xs font-semibold text-secondary md:hidden">{YACHT.planSwipe}</p>
      {plans.map((p, i) => (
        <Sheet key={p.id} plan={p} no={i + 1} />
      ))}
      {/* 표제란: 현업 도면 오른쪽 아래 칸 형식을 줄여서 */}
      <div className="grid gap-px overflow-hidden rounded-card border border-blueprint-line/30 bg-blueprint-line/20 text-xs text-blueprint-line sm:grid-cols-4">
        {[
          ["도면", "배치도 GA (개념)"],
          ["배", `${VESSEL.name} · 길이 ${VESSEL.lengthM}m (가정)`],
          ["배치", layoutSummary(choice)],
          ["작성", BRAND.author],
        ].map(([k, v]) => (
          <div key={k} className="bg-blueprint px-3 py-2">
            <p className="opacity-60">{k}</p>
            <p className="font-semibold">{v}</p>
          </div>
        ))}
        <p className="bg-blueprint px-3 py-2 text-blueprint-accent sm:col-span-4">
          학습용 개념 도면 · 트윈쉽스의 실제 설계가 아닙니다. 치수는 가정이며 축척 막대로 크기를 봅니다. 좌석 · 벤치 줄은 모양을 보여 주는 개념 배치이고 정원을 뜻하지 않아요. 선체 평면은 바닥 위 500mm 에서 자른 단면이에요.
        </p>
      </div>
    </div>
  );
}
