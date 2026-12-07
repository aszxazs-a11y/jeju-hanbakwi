// 추진 · 전기 계통도(단선도, SINGLE LINE DIAGRAM) 데이터 — 전기가 어디서 나와 어디로 가는지 연결만 그립니다.
// 실제 납품 도면 세트의 "Electrical one line"(docs/drawing-research.md)을 본떴습니다.
// 장비는 3D 모형 · 역할 설명에 있는 것(태양광 지붕, 수소 탱크, 연료전지, 배터리, 모터 …)만 넣고,
// 정격(kW · V · Ah) 같은 숫자는 지어내야 하므로 쓰지 않습니다.
// 전기추진선 심사에서 먼저 보는 보호 · 비상 계통은 종류만 넣습니다(12-07):
//   배터리 보호(BMS + 주 차단기) · 모선 절연 감시(IMD) · 비상 전원(주 전원이 꺼져도 항해등 · 통신이 살아 있게 따로 둔 배터리)

export type Sym = "pv" | "shore" | "h2" | "valve" | "fc" | "conv" | "inv" | "battery" | "bms" | "motor" | "prop" | "load";
export type SldNode = { sym: Sym; ko: string; count?: number };
export type SldSystem = {
  sources: SldNode[][]; // 왼쪽: 만드는 쪽(발전 · 충전) → 직류 모선
  storage: SldNode[]; // 왼쪽 아래: 배터리(충전 · 방전 양방향)
  loads: SldNode[][]; // 오른쪽: 직류 모선 → 쓰는 쪽
  note?: string;
};

const PV = (ko = "태양광 지붕"): SldNode[] => [
  { sym: "pv", ko },
  { sym: "conv", ko: "MPPT 충전 제어기" },
];
const SHORE: SldNode[] = [
  { sym: "shore", ko: "육상 충전" },
  { sym: "conv", ko: "충전기" },
];
const H2 = (tank: string): SldNode[] => [
  { sym: "h2", ko: tank },
  { sym: "valve", ko: "감압 밸브" },
  { sym: "fc", ko: "수소 연료전지" },
  { sym: "conv", ko: "DC/DC 변환기" },
];
const DRIVE = (motor: string, prop: string, count = 1): SldNode[] => [
  { sym: "inv", ko: "인버터", count },
  { sym: "motor", ko: motor, count },
  { sym: "prop", ko: prop, count },
];
const HOTEL = (ko: string): SldNode[] => [
  { sym: "conv", ko: "DC/DC 변환기" },
  { sym: "load", ko },
];
/** 주 배터리 + 보호 장치(모선 쪽에 BMS · 주 차단기). 이상이 생기거나 비상 정지를 누르면 주 차단기가 배터리를 모선에서 떼어 냅니다 */
const BATTERY = (ko: string): SldNode[] => [
  { sym: "battery", ko },
  { sym: "bms", ko: "BMS · 주 차단기" },
];
/** 비상 전원: 주 계통이 꺼져도 살아 있어야 하는 부하를 따로 둔 배터리로 */
const EMERGENCY = (ko: string): SldNode[] => [
  { sym: "conv", ko: "충전기" },
  { sym: "battery", ko: "비상 배터리" },
  { sym: "load", ko },
];

export const SYSTEMS: Record<string, SldSystem> = {
  haenyeo_support: {
    sources: [PV(), SHORE],
    storage: BATTERY("배터리 팩"),
    loads: [DRIVE("추진 모터", "프로펠러"), HOTEL("선내 부하 (온열 쉼터 · 조명)"), EMERGENCY("비상 부하 (항해등 · 통신)")],
  },
  floating_shelter: {
    sources: [PV()],
    storage: BATTERY("태양광 배터리"),
    loads: [HOTEL("온열기"), [{ sym: "load", ko: "휴게실 조명" }], EMERGENCY("비상 부하 (알림판 · 정박등)")],
    note: "계류식이라 추진 계통 없음",
  },
  debris_drone: {
    sources: [H2("수소 탱크")],
    storage: BATTERY("배터리"),
    loads: [DRIVE("포드 모터", "프로펠러", 2), [{ sym: "inv", ko: "인버터" }, { sym: "motor", ko: "수거 컨베이어 모터" }], EMERGENCY("자율운항 제어기 · 항해등 · 통신")],
    note: "무인선: 원격 비상 정지가 주 차단기를 엶(개념)",
  },
  wind_ctv: {
    sources: [H2("수소 탱크 (저장실)")],
    storage: BATTERY("배터리"),
    loads: [DRIVE("추진 모터", "추진기", 2), [{ sym: "inv", ko: "인버터" }, { sym: "motor", ko: "갑판 크레인" }], HOTEL("선내 부하 (승객석 · 조타실)"), EMERGENCY("비상 부하 (항해등 · 통신 · 가스 감지)")],
  },
  electric_yacht: {
    sources: [PV(), SHORE],
    storage: BATTERY("배터리 팩"),
    loads: [DRIVE("전기 모터", "프로펠러", 2), HOTEL("선내 부하 (객실 · 선수 침실 · 조명)"), EMERGENCY("비상 부하 (항해등 · 통신)")],
  },
};

/** 모르는 배는 가장 단순한 배터리 전기 추진으로 */
export const systemOf = (slug: string): SldSystem =>
  SYSTEMS[slug] ?? { sources: [SHORE], storage: BATTERY("배터리"), loads: [DRIVE("추진 모터", "프로펠러"), EMERGENCY("비상 부하 (항해등 · 통신)")] };

/**
 * 단선도 배치(화면 px). 가운데 세로 직류 모선, 왼쪽에 만드는 쪽 줄 + 배터리, 오른쪽에 쓰는 쪽 줄.
 * 줄마다 장비를 같은 간격으로 놓습니다. 돌려주는 nodes 의 x · y 는 기호 가운데.
 */
export function sldLayout(sys: SldSystem, area: { x: number; y: number; w: number; h: number }) {
  const left = [...sys.sources, sys.storage];
  const right = sys.loads;
  const rows = Math.max(left.length, right.length);
  const rowH = Math.min(96, area.h / rows);
  const busX = area.x + area.w * 0.46;
  const top = area.y + (area.h - rows * rowH) / 2;
  const rowY = (i: number, n: number) => top + ((rows - n) * rowH) / 2 + rowH * (i + 0.5);
  const nodes: { node: SldNode; x: number; y: number; side: "L" | "R"; row: number }[] = [];
  const maxL = Math.max(...left.map((c) => c.length));
  const maxR = Math.max(...right.map((c) => c.length));
  const stepL = (busX - area.x - 60) / maxL;
  const stepR = (area.x + area.w - busX - 40) / maxR;
  left.forEach((chain, i) => {
    // 모선에 가까운 쪽부터 오른쪽 정렬(마지막 장비가 모선 옆)
    chain.forEach((node, j) => nodes.push({ node, x: busX - 60 - (chain.length - 1 - j) * stepL - stepL / 2 + 20, y: rowY(i, left.length), side: "L", row: i }));
  });
  right.forEach((chain, i) => chain.forEach((node, j) => nodes.push({ node, x: busX + 60 + j * stepR + stepR / 2 - 20, y: rowY(i, right.length), side: "R", row: i })));
  const ys = nodes.map((n) => n.y);
  return { busX, busTop: Math.min(...ys) - 24, busBottom: Math.max(...ys) + 24, nodes, rowH, step: Math.min(stepL, stepR) };
}
