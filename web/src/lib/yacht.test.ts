import { describe, expect, it } from "vitest";
import hulls from "./hulls.json";
import {
  ACCENT_COLORS,
  choiceQuery,
  CUSHION_COLORS,
  DEFAULT_CHOICE,
  HULL_COLORS,
  hasSlot,
  isDisabled,
  isInteriorChange,
  normalizeChoice,
  parseChoice,
  sampleOf,
  slotOf,
  slotToken,
  visibleOptions,
  YACHT_CTA,
  YACHT_SAMPLES,
} from "./yacht";

const fromQuery = (q: string) => {
  const p = new URLSearchParams(q);
  return parseChoice((k) => p.get(k));
};

describe("요트 꾸미기", () => {
  it("샘플 길이는 모형 선형(hulls.json)과 같다", () => {
    for (const s of YACHT_SAMPLES) expect(s.lengthM).toBe((hulls as Record<string, { length: number }>)[s.slug].length);
  });

  it("재질 이름 → 부위: 그늘 굽기 번호(.001)는 떼고, 이름 전체로만 맞춘다", () => {
    const cat = sampleOf("solar_catamaran");
    expect(slotOf(cat, "요트_선체색")).toBe("hull");
    expect(slotOf(cat, "요트_선체색.012")).toBe("hull");
    expect(slotOf(cat, "갑판_티크.003")).toBe("deck");
    expect(slotOf(cat, "요트_상부")).toBeNull(); // 상부는 흰색 그대로(투톤)
    const day = sampleOf("electric_yacht");
    expect(slotOf(day, "쿠션.002")).toBe("cushion");
    expect(slotOf(day, "쿠션_주황")).toBeNull();
  });

  it("주소 ↔ 선택: 그대로 돌아오고, 모르는 값 · 빈 주소는 기본값", () => {
    const c = { ...DEFAULT_CHOICE, sample: "electric_yacht" as const, hull: "navy", deck: "white" as const, upper: "skylounge" as const, cabins: "fourcrew" as const, galley: "down" as const, stern: "platform" as const, energy: "generator" as const, scene: "dusk" as const };
    expect(fromQuery(choiceQuery(c))).toEqual(c);
    expect(fromQuery("")).toEqual(DEFAULT_CHOICE);
    expect(fromQuery("?s=titanic&hull=%3Cscript%3E&deck=gold").hull).toBe(DEFAULT_CHOICE.hull);
    expect(fromQuery("?s=titanic").sample).toBe("solar_catamaran");
  });

  it("배치: 고른 것에 맞는 블렌더 부품 묶음만 켬", () => {
    expect([...visibleOptions(DEFAULT_CHOICE)]).toEqual(["stern_swim"]);
    const lux = visibleOptions({ ...DEFAULT_CHOICE, upper: "skylounge", stern: "platform", energy: "wings" });
    expect([...lux].sort()).toEqual(["solar_wings", "stern_platform", "upper_glass"]);
  });

  it("지붕이 없으면 태양광 날개를 달 수 없음(막고, 주소로 와도 바로잡음)", () => {
    const open = { ...DEFAULT_CHOICE, upper: "open" as const, energy: "wings" as const };
    expect(normalizeChoice(open).energy).toBe("solar");
    expect(isDisabled(open, "energy", "wings")).toBe(true);
    expect(isDisabled(DEFAULT_CHOICE, "energy", "wings")).toBe(false);
    expect(fromQuery("?up=open&energy=wings").energy).toBe("solar");
    expect(visibleOptions(open).has("solar_wings")).toBe(false);
  });

  it("객실 · 주방 · 발전기를 바꾸면 실내 배치 보기로", () => {
    expect(isInteriorChange({ cabins: "owner3" })).toBe(true);
    expect(isInteriorChange({ galley: "down" })).toBe(true);
    expect(isInteriorChange({ energy: "generator" })).toBe(true);
    expect(isInteriorChange({ energy: "wings" })).toBe(false);
    expect(isInteriorChange({ stern: "platform" })).toBe(false);
  });

  it("배치는 쌍동선만 고를 수 있음", () => {
    expect(sampleOf("solar_catamaran").layout).toBe(true);
    expect(sampleOf("electric_yacht").layout).toBe(false);
  });

  it("문의는 트윈쉽스 공식 홈페이지 문의 부분, 영상은 공식 유튜브", () => {
    expect(YACHT_CTA.contact.href).toBe("https://www.twinships.co.kr/#contact-title");
    expect(YACHT_CTA.video.href).toMatch(/^https:\/\/www\.youtube\.com\/watch\?v=/);
  });

  it("색 토큰: 고른 칸의 토큰, 티크는 원래 무늬(null)", () => {
    expect(slotToken({ ...DEFAULT_CHOICE, hull: "navy" }, "hull")).toBe("--color-yacht-navy");
    expect(slotToken(DEFAULT_CHOICE, "deck")).toBeNull();
    expect(slotToken({ ...DEFAULT_CHOICE, deck: "white" }, "deck")).toBe("--color-yacht-deck-white");
    for (const s of [...HULL_COLORS, ...ACCENT_COLORS, ...CUSHION_COLORS]) expect(s.token).toMatch(/^--color-yacht-/);
  });

  it("데이 크루저는 포인트 칸이 없다", () => {
    expect(hasSlot(sampleOf("electric_yacht"), "accent")).toBe(false);
    expect(hasSlot(sampleOf("solar_catamaran"), "accent")).toBe(true);
  });
});
