import { describe, expect, it } from "vitest";
import { DEFAULT_CHOICE, type YachtChoice } from "./yacht";
import { specRows, specText } from "./yachtSpec";

const cat: YachtChoice = DEFAULT_CHOICE;
const mono: YachtChoice = { ...DEFAULT_CHOICE, sample: "electric_yacht" };
const labels = (c: YachtChoice) => specRows(c).map(([k]) => k);

describe("요트 사양 요약", () => {
  it("쌍동선은 배치 다섯 항목과 색 · 마감을 모두 적는다", () => {
    expect(labels(cat)).toEqual(["기본 모형", "배치 요약", "위층", "객실", "주방", "선미", "에너지", "선체색", "포인트 띠", "쿠션 · 선베드", "갑판 바닥"]);
  });

  it("단동선은 고를 수 없는 배치 · 포인트 띠 줄을 만들지 않는다", () => {
    expect(labels(mono)).toEqual(["기본 모형", "선체색", "쿠션 · 선베드", "갑판 바닥"]);
  });

  it("고른 것을 화면의 이름 그대로 적는다", () => {
    const rows = Object.fromEntries(specRows({ ...cat, upper: "skylounge", hull: "navy", deck: "white" }));
    expect(rows["위층"]).toBe("유리 스카이 라운지");
    expect(rows["선체색"]).toBe("딥 네이비");
    expect(rows["갑판 바닥"]).toBe("화이트 합성 갑판");
    expect(rows["기본 모형"]).toContain("길이 18m 가정");
  });

  it("복사할 글은 학습용임을 첫 줄에 적고, 주소가 있을 때만 다시 보기 줄을 붙인다", () => {
    const text = specText(cat, "https://example.com/yacht?s=solar_catamaran");
    expect(text.split("\n")[0]).toContain("학습용 개념 모형");
    expect(text).toContain("- 객실: 객실 4개");
    expect(text.split("\n").at(-1)).toBe("- 다시 보기: https://example.com/yacht?s=solar_catamaran");
    expect(specText(cat)).not.toContain("다시 보기");
  });

  it("가격 · 성능 숫자를 지어내지 않는다", () => {
    expect(specText(cat)).not.toMatch(/\d\s*(원|만원|억)|\$|노트|kW/);
  });
});
