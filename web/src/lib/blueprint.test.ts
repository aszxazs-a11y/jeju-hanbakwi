import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { printScale, spaceName, blueprintCameras, blueprintLayout, blueprintLines, compartments, formatMeters, formatMm, frameStations, DRAWING_SHEETS, gridLayout, sheetInfo, sheetSize, spreadMarks } from "./blueprint";
import { VESSELS } from "./scenes";
import { buildShip, disposeShip } from "./shipModels";

describe("시트 크기(떨림 막기)", () => {
  it("소수 크기는 내림해서 그림이 틀보다 커지지 않는다", () => {
    // 화면 배율 80% 에서 틀이 1101.6px 이면 반올림(1102)은 틀을 넘어 스크롤 막대가 생김
    expect(sheetSize(1101.6, 687.6)).toEqual({ w: 1101, h: 687 });
    expect(sheetSize(1102, 688)).toEqual({ w: 1102, h: 688 });
    expect(sheetSize(-1, 0)).toEqual({ w: 0, h: 0 });
  });
});

describe("수밀격벽 · 구획(개념)", () => {
  it("선미 · 선수 공간이 양 끝에 있고, 구획이 빈틈없이 이어진다", () => {
    const { rooms, bulkheads } = compartments(
      [
        { name: "배터리 팩", x0: -0.6, x1: 2.1 },
        { name: "전기 추진 모터", x0: -4.1, x1: -3.1 },
        { name: "어획물 수조", x0: -3.7, x1: -2.3 },
      ],
      12,
    );
    expect(rooms[0].name).toContain("AFT PEAK");
    expect(rooms[rooms.length - 1].name).toContain("FORE PEAK");
    for (let i = 1; i < rooms.length; i++) expect(rooms[i].x0).toBeCloseTo(rooms[i - 1].x1);
    expect(rooms[0].x0).toBeCloseTo(-6);
    expect(rooms[rooms.length - 1].x1).toBeCloseTo(6);
    // 겹치는 모터 · 수조는 한 구획, 배터리는 따로, 배터리 앞 긴 빈 구간은 VOID → 격벽 4개
    expect(bulkheads).toHaveLength(4);
    expect(rooms.map((r) => r.name)).toEqual(["선미 격실 AFT PEAK", "모터실 · 어창", "배터리실", "빈 공간 VOID", "선수 격실 FORE PEAK"]);
    // 한 구획이 배 길이의 40% 를 넘지 않는다(전에는 배터리 구획이 절반이었음)
    for (const r of rooms) expect(r.x1 - r.x0).toBeLessThanOrEqual(12 * 0.4);
    expect(rooms.find((r) => r.name.includes("배터리"))?.kind).toBe("tank");
  });
  it("안쪽 부품이 없으면 가운데는 빈 공간", () => {
    const { rooms } = compartments([], 10);
    expect(rooms.map((r) => r.kind)).toEqual(["peak", "void", "peak"]);
  });
  it("원형 부유체는 선수 · 선미 공간 없이 안쪽 구획만", () => {
    const { rooms, bulkheads } = compartments(
      [
        { name: "태양광 배터리", x0: -1.6, x1: 0.4 },
        { name: "식수 탱크", x0: 1.0, x1: 2.0 },
      ],
      6,
      true,
    );
    expect(rooms.some((r) => r.kind === "peak")).toBe(false);
    expect(rooms[0].x0).toBeCloseTo(-3);
    expect(rooms[rooms.length - 1].x1).toBeCloseTo(3);
    expect(bulkheads).toHaveLength(1);
  });
  it("치수는 mm, 천 단위 쉼표", () => {
    expect(formatMm(12)).toBe("12,000");
    expect(formatMm(4.5)).toBe("4,500");
  });
});

describe("도면 배치", () => {
  const size = { L: 12, H: 4, B: 4 };
  it("세 그림이 화면 안에 들어가고 서로 겹치지 않는다", () => {
    const { profile, plan, front } = blueprintLayout(600, 400, size);
    for (const r of [profile, plan, front]) {
      expect(r.x).toBeGreaterThanOrEqual(0);
      expect(r.y).toBeGreaterThanOrEqual(0);
      expect(r.x + r.w).toBeLessThanOrEqual(600);
      expect(r.y + r.h).toBeLessThanOrEqual(400);
    }
    expect(plan.y).toBeGreaterThan(profile.y + profile.h);
    expect(front.x).toBeGreaterThan(profile.x + profile.w);
  });
  it("세 그림이 같은 축척이다", () => {
    const { scale, profile, plan, front } = blueprintLayout(900, 500, size);
    expect(profile.w / size.L).toBeCloseTo(scale);
    expect(plan.h / size.B).toBeCloseTo(scale);
    expect(front.h / size.H).toBeCloseTo(scale);
  });
  it("늑골 번호: 큰 배 1m, 작은 배 0.5m 간격, 선미가 0번", () => {
    const big = frameStations(-10, 10);
    expect(big.spacing).toBe(1);
    expect(big.frames[0]).toEqual({ n: 0, x: -10 });
    expect(big.frames.at(-1)?.n).toBe(20);
    expect(frameStations(-4, 4).spacing).toBe(0.5);
  });
  it("치수 글자", () => {
    expect(formatMeters(12)).toBe("12m");
    expect(formatMeters(4.46)).toBe("4.5m");
    expect(formatMeters(1.7)).toBe("1.7m");
  });
});

describe("도면 선", () => {
  it("배마다 선이 나오고, 카메라 크기가 배 크기와 같다", () => {
    for (const v of VESSELS) {
      const ship = buildShip(v.slug, v.assumed_length_m, v.assumed_beam_m);
      const { group, box } = blueprintLines(ship, { line: 0xffffff, inner: 0x88ccff, accent: 0xff9900 });
      expect(group.children.length).toBeGreaterThan(20);
      const cams = blueprintCameras(box);
      expect(cams.size.L).toBeGreaterThan((v.assumed_length_m ?? 0) * 0.9);
      expect(cams.profile.right - cams.profile.left).toBeCloseTo(cams.size.L);
      disposeShip(ship);
      disposeShip(group);
    }
  });
  it("안쪽 부품은 점선으로 그린다", () => {
    const ship = buildShip("haenyeo_support", 12, 4);
    const { group } = blueprintLines(ship, { line: 1, inner: 2, accent: 3 });
    const dashed = group.children.filter((c) => c instanceof THREE.LineSegments && c.material instanceof THREE.LineDashedMaterial);
    expect(dashed.length).toBeGreaterThan(1);
  });
});

describe("도면 세트(시트)", () => {
  it("시트마다 종류 기호와 번호가 붙은 도면번호 · 시트 번호를 만든다", () => {
    const n = DRAWING_SHEETS.length;
    expect(sheetInfo("JJ-01-GA-001", "ga")).toMatchObject({ no: "JJ-01-GA-001", of: `SHEET 1 OF ${n}` });
    expect(sheetInfo("JJ-03-GA-001", "lines")).toMatchObject({ no: "JJ-03-LP-003", of: `SHEET 3 OF ${n}`, code: "LP" });
    // 도면번호가 모두 다르다
    expect(new Set(DRAWING_SHEETS.map((s) => sheetInfo("JJ-01-GA-001", s.id).no)).size).toBe(n);
  });
});

describe("여러 그림 배치", () => {
  const area = { x: 0, y: 0, w: 800, h: 600 };
  it("긴 배는 위아래로 쌓고, 원형(길이 = 폭)은 옆으로도 놓는다", () => {
    const long = gridLayout(area, 14, 4.5, 3);
    expect(long.rects[1].x).toBeCloseTo(long.rects[0].x);
    expect(long.rects[1].y).toBeGreaterThan(long.rects[0].y + long.rects[0].h);
    const round = gridLayout(area, 6, 6, 3);
    expect(round.rects[1].x).toBeGreaterThan(round.rects[0].x + round.rects[0].w);
  });
  it("모든 그림이 영역 안에 있다", () => {
    for (const [L, B] of [[20, 7], [6, 6], [10, 5]]) {
      const { rects } = gridLayout(area, L, B, 3);
      for (const r of rects) {
        expect(r.x).toBeGreaterThanOrEqual(0);
        expect(r.x + r.w).toBeLessThanOrEqual(800 + 1e-6);
        expect(r.y + r.h).toBeLessThanOrEqual(600 + 1e-6);
      }
    }
  });
});

describe("번호 원 비켜 놓기", () => {
  it("같은 자리 세 개는 위아래로 벌어지고, 떨어진 것은 그대로", () => {
    const out = spreadMarks([{ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 0 }, { x: 100, y: 0 }]);
    for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) expect(Math.hypot(out[i].x - out[j].x, out[i].y - out[j].y)).toBeGreaterThanOrEqual(17);
    expect(out[3]).toEqual({ x: 100, y: 0 });
  });
});

describe("printScale", () => {
  it("A3(420mm)에 꽉 차게 뽑았을 때의 축척: 1m 가 몇 mm 로 그려지는지에서 구한다", () => {
    // 시트 1050px 가 420mm → 1px = 0.4mm. 1m = 50px = 20mm → 1:50
    expect(printScale(50, 1050)).toBe("약 1:50 (A3)");
  });

  it("읽기 쉽게 5 · 10 단위로 맞춘다", () => {
    expect(printScale(46, 1050)).toBe("약 1:55 (A3)"); // 54.3 → 55
    expect(printScale(20, 1050)).toBe("약 1:130 (A3)"); // 125 → 130
  });

  it("값이 없으면 NTS", () => {
    expect(printScale(0, 1050)).toBe("NTS");
  });
});

describe("spaceName", () => {
  it("장비 이름을 공간 이름으로(같은 공간은 한 번만)", () => {
    expect(spaceName(["전기 추진 모터", "어획물 수조"])).toBe("모터실 · 어창");
    expect(spaceName(["배터리 팩", "배터리"])).toBe("배터리실");
    expect(spaceName(["수소 연료전지"])).toBe("연료전지실");
  });
  it("모르는 이름은 그대로", () => {
    expect(spaceName(["작업 창고"])).toBe("작업 창고");
  });
});
