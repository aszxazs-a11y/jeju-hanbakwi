import { describe, expect, it } from "vitest";
import { DEFAULT_CHOICE, type YachtChoice } from "./yacht";
import { BLANK, specRows, specSections, specText } from "./yachtSpec";

const other: YachtChoice = { upper: "open", seating: "table", boarding: "stern", charge: "ship" };

describe("설계 의뢰 메모", () => {
  it("세 묶음: 배 · 설계 범위 / 설계 선택 / 선사가 채울 운항 조건", () => {
    expect(specSections(DEFAULT_CHOICE).map((s) => s.title)).toEqual(["배 · 설계 범위", "설계 선택", "선사가 채울 운항 조건"]);
  });

  it("설계 선택은 설계를 크게 바꾸는 순서(충전 → 승하선 → 좌석 → 위층)로, 화면의 이름 그대로", () => {
    const rows = specSections(other)[1].rows;
    expect(rows.map(([k]) => k)).toEqual(["충전 방식", "승하선", "실내 좌석", "위층", "함께 검토할 것"]);
    const m = Object.fromEntries(rows);
    expect(m["충전 방식"]).toBe("선박 간 충전");
    expect(m["승하선"]).toBe("선미 승하선 발판");
    expect(m["함께 검토할 것"]).toContain("충전선 계류");
  });

  it("설계 범위는 특구 공고와 같은 기본설계 · 상세설계 · 건조 감리", () => {
    expect(Object.fromEntries(specRows(DEFAULT_CHOICE))["설계 범위"]).toBe("기본설계 · 상세설계 · 건조 감리");
  });

  it("운항 조건은 값을 지어내지 않고 빈칸(선사가 채움)", () => {
    const rows = specSections(DEFAULT_CHOICE)[2].rows;
    expect(rows.length).toBeGreaterThanOrEqual(4);
    for (const [, v] of rows) expect(v).toBe(BLANK);
  });

  it("복사할 글은 학습용 초안임을 첫 줄에 적고, 묶음 머리줄 · 주소가 있을 때만 다시 보기 줄", () => {
    const text = specText(DEFAULT_CHOICE, "https://example.com/yacht?up=covered");
    const lines = text.split("\n");
    expect(lines[0]).toContain("설계 의뢰 메모");
    expect(lines[0]).toContain("학습용");
    expect(lines).toContain("■ 선사가 채울 운항 조건");
    expect(text).toContain("- 충전 방식: 항만 충전");
    expect(lines.at(-1)).toBe("- 다시 보기: https://example.com/yacht?up=covered");
    expect(specText(DEFAULT_CHOICE)).not.toContain("다시 보기");
  });

  it("가격 · 성능 · 정원 숫자를 지어내지 않는다", () => {
    for (const c of [DEFAULT_CHOICE, other]) expect(specText(c)).not.toMatch(/\d\s*(원|만원|억|명|kWh|kW|노트)|\$/);
  });
});
