// 선도(LINES PLAN) 계산 — 조선소가 선형을 확정할 때 가장 먼저 그리는 도면입니다. (docs/drawing-research.md 3장 1단계)
// 실제 선도처럼 같은 선체를 세 방향에서 자른 선으로 보여 줍니다.
//   - 측면도(SHEER PLAN): 용골 · 현측(갑판 가장자리) 선 + 버톡선(BT, 세로로 자른 단면)
//   - 반폭도(HALF-BREADTH PLAN): 수선(WL, 높이별로 수평으로 자른 윤곽)의 반폭
//   - 정면 선도(BODY PLAN): 스테이션(ST)별 단면. 관례대로 왼쪽 = 선미 쪽 절반, 오른쪽 = 선수 쪽 절반
// 그리고 이 숫자들을 표로 옮긴 오프셋 표(TABLE OF OFFSETS).
// 숫자는 모두 hulls.json(선형 숫자)에서 계산하므로 지어낸 값이 없습니다. 3D 모형도 같은 숫자로 만들어 서로 맞습니다.
// 높이는 기준선(BL, 배 가운데 용골 바닥)에서 잰 값(ABL), 폭은 중심선(CL)에서 잰 반폭입니다. 단위 m(표는 mm).
import { deckY, keelY, sectionPoints, widthAtLevel, type HullParams } from "./hullForm";
import type { Rect } from "./blueprint";

export type Pt = [number, number];

export type Lines = {
  length: number;
  draft: number;
  depth: number; // 배 가운데 깊이(BL → 갑판)
  top: number; // 가장 높은 현측 높이(ABL, 현호 때문에 뱃머리)
  maxHalf: number; // 가장 넓은 반폭(플레어 포함)
  stations: { n: number; x: number }[];
  waterlines: { n: number; h: number; dwl: boolean }[]; // h = 높이(ABL)
  buttocks: { n: number; z: number }[]; // z = 중심선에서 거리
  outline: Pt[]; // 측면 윤곽(닫힌 다각형) [x, h]
  gunwale: Pt[]; // 갑판 가장자리 반폭 [x, z]
  wlCurves: Pt[][]; // 수선마다 [x, z]
  btCurves: Pt[][]; // 버톡선마다 [x, h]
  sections: Pt[][]; // 스테이션마다 [z, h]
  offsets: { label: string; values: (number | null)[] }[]; // 오프셋 표(m). 열 = 스테이션
};

/** 선형을 k 배로(배 길이를 가정 값에 맞출 때). 선형 공식은 길이 · 폭 · 높이에 비례하므로 모양은 그대로입니다. */
export function scaleHull(p: HullParams, k: number): HullParams {
  return { ...p, length: p.length * k, beam: p.beam * k, freeboard: p.freeboard * k, draft: p.draft * k, spacing: p.spacing && p.spacing * k };
}

/** 단면(중심선 → 바깥, 반폭이 계속 커짐)에서 반폭 z 일 때 높이. 단면이 거기까지 닿지 않으면 null */
export function heightAtHalfBreadth(section: Pt[], z: number): number | null {
  for (let j = 0; j < section.length - 1; j++) {
    const [z0, y0] = section[j];
    const [z1, y1] = section[j + 1];
    if (z >= z0 && z <= z1 && z1 > z0) return y0 + ((z - z0) / (z1 - z0)) * (y1 - y0);
  }
  return null;
}

/** 0.05m(50mm) 단위로 반올림 — 실제 선도의 버톡 간격처럼 읽기 쉬운 숫자로 */
const round50 = (m: number) => Math.max(0.05, Math.round(m / 0.05) * 0.05);

/**
 * 선도 숫자를 모두 계산합니다.
 * stationCount = 스테이션 칸 수(실제 선도 관례 10칸, 0 = 선미 AP · 10 = 선수 FP), fine = 곡선을 매끄럽게 그릴 촘촘한 칸 수
 */
export function linesPlan(p: HullParams, stationCount = 10, fine = 48): Lines {
  const L = p.length;
  const T = p.draft;
  const abl = (y: number) => y + T; // 물높이 기준 → 기준선 기준
  const xOf = (s: number) => (s - 0.5) * L;
  const fineS = Array.from({ length: fine + 1 }, (_, i) => i / fine);
  const fineSec = fineS.map((s) => sectionPoints(p, s));

  const stations = Array.from({ length: stationCount + 1 }, (_, n) => ({ n, x: xOf(n / stationCount) }));
  const stSec = stations.map((_, n) => sectionPoints(p, n / stationCount));

  // 수선: 흘수의 절반 간격. WL2 가 설계 수선(DWL), 갑판 아래까지만
  const depth = T + p.freeboard;
  const step = T / 2;
  const waterlines: Lines["waterlines"] = [];
  for (let n = 1; step * n < depth - step * 0.3; n++) waterlines.push({ n, h: step * n, dwl: n === 2 });

  const maxHalf = Math.max(...fineSec.map((sec) => sec[sec.length - 1][0]));
  const hb = p.beam / 2;
  const buttocks = [1, 2, 3].map((n) => ({ n, z: round50((hb * n) / 4) })).filter((b, i, all) => i === 0 || b.z > all[i - 1].z);

  const sheer: Pt[] = fineS.map((s) => [xOf(s), abl(deckY(p, s))]);
  const keel: Pt[] = fineS.map((s) => [xOf(s), abl(keelY(p, s))]);
  const outline: Pt[] = [...sheer, ...[...keel].reverse()];
  const gunwale: Pt[] = fineSec.map((sec, i) => [xOf(fineS[i]), sec[sec.length - 1][0]]);

  const wlCurves = waterlines.map((wl) => {
    const pts: Pt[] = [];
    fineSec.forEach((sec, i) => {
      const z = widthAtLevel(sec, wl.h - T);
      if (z !== null) pts.push([xOf(fineS[i]), z]);
    });
    return pts;
  });
  // 버톡선: 선체 바닥을 따라가다 뱃머리에서 좁아진 선체 옆면을 타고 올라가 현측(갑판 가장자리)에서 끝납니다.
  // 두 칸 사이에서 갑판 반폭이 버톡 위치보다 좁아지면, 그 사이 현측과 만나는 점을 더해 선이 허공에서 끊기지 않게 합니다.
  const btCurves = buttocks.map((bt) => {
    const pts: Pt[] = [];
    fineSec.forEach((sec, i) => {
      const y = heightAtHalfBreadth(sec, bt.z);
      if (y !== null) pts.push([xOf(fineS[i]), abl(y)]);
      const next = fineSec[i + 1];
      if (!next) return;
      const za = sec[sec.length - 1][0];
      const zb = next[next.length - 1][0];
      if ((za >= bt.z) !== (zb >= bt.z)) {
        const t = (za - bt.z) / (za - zb);
        const ya = sec[sec.length - 1][1];
        const yb = next[next.length - 1][1];
        pts.push([xOf(fineS[i] + (fineS[i + 1] - fineS[i]) * t), abl(ya + (yb - ya) * t)]);
      }
    });
    return pts;
  });
  const sections = stSec.map((sec) => sec.map(([z, y]) => [z, abl(y)] as Pt));

  const offsets: Lines["offsets"] = [
    { label: "용골 높이 KEEL", values: stSec.map((sec) => abl(sec[0][1])) },
    { label: "현측 높이 SHEER", values: stSec.map((sec) => abl(sec[sec.length - 1][1])) },
    { label: "갑판 반폭 DECK", values: stSec.map((sec) => sec[sec.length - 1][0]) },
    ...[...waterlines].reverse().map((wl) => ({
      label: `${wl.dwl ? "DWL" : `WL${wl.n}`} 반폭`,
      values: stSec.map((sec) => widthAtLevel(sec, wl.h - T)),
    })),
  ];

  return {
    length: L,
    draft: T,
    depth,
    top: Math.max(...sheer.map(([, h]) => h)),
    maxHalf,
    stations,
    waterlines,
    buttocks,
    outline,
    gunwale,
    wlCurves,
    btCurves,
    sections,
    offsets,
  };
}

/** 오프셋 표 칸 글자: m → mm 정수, 값이 없으면(선체 밖) "—" */
export const offsetText = (m: number | null) => (m === null ? "—" : String(Math.round(m * 1000)));

/**
 * 선도 시트 배치(화면 픽셀). 왼쪽 위 측면도, 그 오른쪽 정면 선도, 아래 반폭도, 맨 아래 오프셋 표.
 * 세 그림이 같은 축척이라 스테이션 · 수선이 서로 맞습니다. side = 오른쪽 표제란 칸 너비, tableH = 오프셋 표 높이
 */
export function linesLayout(w: number, h: number, lines: Lines, tableH: number, side = 250) {
  const frame = 22;
  const padL = 70; // 수선 이름 자리
  const padR = 36;
  const titleH = 34; // 그림 제목
  const below = 30; // 측면도 아래 스테이션 번호
  const gap = 56; // 측면도 ↔ 정면 선도
  const bodyW = 2 * lines.maxHalf;
  const areaTop = frame + titleH;
  const areaH = h - frame * 2 - titleH - tableH - 16;
  const availW = w - side - frame * 2 - padL - padR - gap;
  const availH = areaH - below - titleH;
  // 측면도는 너비의 80% 까지만 — 길고 가는 선체에서도 정면 선도 자리(20%)가 남게
  const s = Math.max(1, Math.min(availW / (lines.length + bodyW), (availW * 0.8) / lines.length, availH / (lines.top + lines.maxHalf)));
  const used = (lines.top + lines.maxHalf) * s + below + titleH;
  const y0 = areaTop + Math.max(0, (areaH - used) / 2);
  const profile: Rect = { x: frame + padL, y: y0, w: lines.length * s, h: lines.top * s };
  const plan: Rect = { x: profile.x, y: profile.y + profile.h + below + titleH, w: profile.w, h: lines.maxHalf * s };
  const table: Rect = { x: frame + 12, y: h - frame - tableH - 6, w: w - side - frame * 2 - 18, h: tableH };
  // 정면 선도는 측면도 오른쪽 빈자리를 다 써서 크게(최대 4배). 쌍동선 한쪽 선체처럼 가는 선체는 같은 축척이면 너무 작아
  // 실제 도면에서도 정면 선도만 확대해 축척을 따로 적습니다. 반폭도는 스테이션이 측면도와 맞아야 해서 같은 축척 그대로.
  const bodyX = profile.x + profile.w + gap;
  const roomW = w - side - frame - padR - 40 - bodyX;
  const roomH = table.y - 48 - y0;
  const bodyS = Math.max(s, Math.min(s * 4, roomW / bodyW, roomH / lines.top));
  const body: Rect = { x: bodyX, y: y0, w: bodyW * bodyS, h: lines.top * bodyS };
  return { s, bodyS, profile, body, plan, table };
}
