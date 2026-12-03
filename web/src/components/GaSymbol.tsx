"use client";

// GA 기호 한 개(평면도 위). 실제 일반배치도 관례를 단순하게 다시 그림:
// 문 = 벽 틈 + 바깥으로 연 문짝 + 닫히는 호 / 해치 = X 친 사각 / 사다리 = 가로대 + VL / 계선주 = 쌍기둥 동그라미 /
// 구명환 = 이중 원 / 구명뗏목 = 둥근 통 + LR. 크기는 모형의 실제 폭(m)을 축척대로, 너무 작으면 읽을 수 있는 최소 크기로.
import { LINE } from "@/components/sheetParts";
import { doorGeometry, type GaSymbol } from "@/lib/gaSymbols";

type Props = { sym: GaSymbol; px: (x: number) => number; pz: (z: number) => number; s: number };

export function GaSym({ sym, px, pz, s }: Props) {
  const cx = px(sym.x);
  const cy = pz(sym.z);
  const stroke = { stroke: LINE, strokeWidth: 1.1, fill: "none" } as const;
  // 기호의 '바깥 방향'(fx, fz)을 화면 각도로: 사다리 · 뗏목 같은 사각형을 배 방향에 맞춰 돌림
  const deg = (Math.atan2(sym.fz, sym.fx) * 180) / Math.PI;
  switch (sym.kind) {
    case "door": {
      const g = doorGeometry(sym);
      const r = g.r * s;
      // 호의 방향(시계 · 반시계)은 a→c 와 a→b 의 회전 방향으로 정함
      const cross = (g.c.x - g.a.x) * (g.b.z - g.a.z) - (g.c.z - g.a.z) * (g.b.x - g.a.x);
      return (
        <g>
          <line x1={px(g.a.x)} y1={pz(g.a.z)} x2={px(g.b.x)} y2={pz(g.b.z)} stroke="var(--color-blueprint)" strokeWidth="3" />
          <line x1={px(g.a.x)} y1={pz(g.a.z)} x2={px(g.c.x)} y2={pz(g.c.z)} {...stroke} strokeWidth={1.4} />
          <path d={`M${px(g.c.x)},${pz(g.c.z)} A${r},${r} 0 0 ${cross > 0 ? 1 : 0} ${px(g.b.x)},${pz(g.b.z)}`} {...stroke} strokeDasharray="3 2" strokeWidth={0.9} />
        </g>
      );
    }
    case "hatch": {
      const w = Math.max(8, (sym.w || 0.6) * s);
      const l = Math.max(8, (sym.l || 0.6) * s);
      return (
        <g>
          <rect x={cx - l / 2} y={cy - w / 2} width={l} height={w} {...stroke} />
          <path d={`M${cx - l / 2},${cy - w / 2} L${cx + l / 2},${cy + w / 2} M${cx + l / 2},${cy - w / 2} L${cx - l / 2},${cy + w / 2}`} {...stroke} strokeWidth={0.8} />
        </g>
      );
    }
    case "ladder": {
      const w = Math.max(9, (sym.w || 0.5) * s);
      const d = Math.max(6, 0.35 * s);
      // 글자는 사다리 옆(벽 방향 끝)에: 바깥 쪽에 두면 선미 끝의 CL 글자와 겹침
      const tx = cx - sym.fz * (w / 2 + 7);
      const ty = cy + sym.fx * (w / 2 + 7);
      return (
        <g>
          <g transform={`rotate(${deg} ${cx} ${cy})`}>
            <rect x={cx - d / 2} y={cy - w / 2} width={d} height={w} {...stroke} />
            {[1, 2, 3].map((i) => (
              <line key={i} x1={cx - d / 2} y1={cy - w / 2 + (w * i) / 4} x2={cx + d / 2} y2={cy - w / 2 + (w * i) / 4} {...stroke} strokeWidth={0.8} />
            ))}
          </g>
          <text x={tx} y={ty + 3} fill={LINE} fontSize="7.5" fontWeight="700" textAnchor="middle">
            VL
          </text>
        </g>
      );
    }
    case "bollard": {
      const r = Math.max(2.2, 0.06 * s);
      const gap = Math.max(3, 0.12 * s);
      return (
        <g>
          <circle cx={cx - gap} cy={cy} r={r} {...stroke} />
          <circle cx={cx + gap} cy={cy} r={r} {...stroke} />
          <line x1={cx - gap + r} y1={cy} x2={cx + gap - r} y2={cy} {...stroke} strokeWidth={0.8} />
        </g>
      );
    }
    case "lifebuoy": {
      const r = Math.max(4.5, 0.34 * s);
      return (
        <g>
          <circle cx={cx} cy={cy} r={r} fill="var(--color-blueprint)" stroke={LINE} strokeWidth={1.1} />
          <circle cx={cx} cy={cy} r={r * 0.5} {...stroke} />
        </g>
      );
    }
    case "liferaft": {
      const w = Math.max(7, (sym.w || 0.6) * s);
      const l = Math.max(12, (sym.l || 1.1) * s);
      return (
        <g transform={`rotate(${deg + 180} ${cx} ${cy})`}>
          <rect x={cx - l / 2} y={cy - w / 2} width={l} height={w} rx={w / 2} fill="var(--color-blueprint)" stroke={LINE} strokeWidth={1.1} />
          <text x={cx} y={cy + 3} fill={LINE} fontSize="7.5" fontWeight="700" textAnchor="middle" transform={`rotate(${-(deg + 180)} ${cx} ${cy})`}>
            LR
          </text>
        </g>
      );
    }
  }
}
