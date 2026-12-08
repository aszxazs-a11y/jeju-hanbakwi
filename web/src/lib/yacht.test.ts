import { describe, expect, it } from "vitest";
import hulls from "./hulls.json";
import {
  BOARDING_OPTIONS,
  CHARGE_OPTIONS,
  CHOICE_GROUPS,
  DESIGN_STAGES,
  reviewItems,
  choiceQuery,
  DEFAULT_CHOICE,
  isInteriorChange,
  parseChoice,
  SEATING_OPTIONS,
  UPPER_OPTIONS,
  VESSEL,
  visibleOptions,
  YACHT_CTA,
  type YachtChoice,
} from "./yacht";

const fromQuery = (q: string) => {
  const p = new URLSearchParams(q);
  return parseChoice((k) => p.get(k));
};

describe("전기 레저관광선 구성안 · 고르기", () => {
  it("배 길이는 모형 선형(hulls.json)과 같다", () => {
    expect(VESSEL.lengthM).toBe((hulls as Record<string, { length: number }>)[VESSEL.slug].length);
  });

  it("개인 요트 항목(선베드 · 수영 발판 · 텐더 · 객실 · 색)은 고르는 칸에 없다", () => {
    const names = [...UPPER_OPTIONS, ...SEATING_OPTIONS, ...BOARDING_OPTIONS, ...CHARGE_OPTIONS].map((o) => `${o.name} ${o.hint}`).join(" ");
    expect(names).not.toMatch(/선베드|수영|텐더|침실|객실 넷|스카이 라운지|플라이브리지/);
    expect(Object.keys(DEFAULT_CHOICE).sort()).toEqual(["boarding", "charge", "seating", "upper"]);
  });

  it("주소 ↔ 선택: 그대로 돌아오고, 모르는 값 · 빈 주소 · 예전 요트 주소는 기본값", () => {
    const c: YachtChoice = { upper: "open", seating: "table", boarding: "stern", charge: "ship" };
    expect(fromQuery(choiceQuery(c))).toEqual(c);
    expect(fromQuery("")).toEqual(DEFAULT_CHOICE);
    expect(fromQuery("?up=%3Cscript%3E&seat=sofa&board=heli&charge=nuclear")).toEqual(DEFAULT_CHOICE);
    expect(fromQuery("?s=solar_catamaran&up=skylounge&in=lounge&stern=platform&hull=navy")).toEqual(DEFAULT_CHOICE);
  });

  it("고른 것에 맞는 블렌더 부품 묶음만 켬(위층 지붕 · 승하선 · 충전구)", () => {
    expect([...visibleOptions(DEFAULT_CHOICE)].sort()).toEqual(["board_side", "charge_port", "upper_roof"]);
    expect([...visibleOptions({ upper: "open", seating: "table", boarding: "stern", charge: "ship" })].sort()).toEqual(["board_stern", "charge_ship"]);
  });

  it("충전 방식은 제주 특구 공고의 실증 두 가지와 같은 이름", () => {
    expect(CHARGE_OPTIONS.map((o) => o.name)).toEqual(["항만 충전", "선박 간 충전"]);
  });

  it("실내 좌석을 바꾸면 실내 배치 보기로, 나머지는 겉에서 보임", () => {
    expect(isInteriorChange({ seating: "table" })).toBe(true);
    expect(isInteriorChange({ charge: "ship" })).toBe(false);
    expect(isInteriorChange({ boarding: "stern" })).toBe(false);
  });

  it("고르는 글에 정원 · 가격 숫자를 쓰지 않음", () => {
    const all = [VESSEL.summary, ...[...UPPER_OPTIONS, ...SEATING_OPTIONS, ...BOARDING_OPTIONS, ...CHARGE_OPTIONS].flatMap((o) => [o.hint, o.review])].join(" ");
    expect(all).not.toMatch(/\d\s*(명|원|억)|정원 \d/);
  });

  it("문의는 트윈쉽스 공식 홈페이지 문의 부분, 영상은 공식 유튜브", () => {
    expect(YACHT_CTA.contact.href).toBe("https://www.twinships.co.kr/#contact-title");
    expect(YACHT_CTA.video.href).toMatch(/^https:\/\/www\.youtube\.com\/watch\?v=/);
  });
});

describe("설계 회사 관점(12-08 현업 재검토)", () => {
  it("설계 선택은 설계를 크게 바꾸는 순서: 충전 → 승하선 → 좌석 → 위층", () => {
    expect(CHOICE_GROUPS.map((g) => g.key)).toEqual(["charge", "boarding", "seating", "upper"]);
    for (const g of CHOICE_GROUPS) for (const o of g.list) expect(o.review.length).toBeGreaterThan(0);
  });

  it("고른 선택마다 함께 검토할 것이 하나씩", () => {
    const items = reviewItems({ upper: "covered", seating: "theater", boarding: "side", charge: "ship" });
    expect(items).toHaveLength(4);
    expect(items[0]).toContain("충전선");
    expect(items[3]).toContain("복원성");
  });

  it("설계 단계: 기본설계 → 상세설계 → 도면 승인 · 검사 → 건조 감리, 이 페이지가 보여 주는 것은 기본설계의 일반배치도뿐", () => {
    expect(DESIGN_STAGES.map((s) => s.name)).toEqual(["기본설계", "상세설계", "도면 승인 · 검사", "건조 감리"]);
    expect(DESIGN_STAGES.filter((s) => s.shown).map((s) => s.shown)).toEqual(["일반배치도(GA)"]);
    for (const s of DESIGN_STAGES) if (s.shown) expect(s.outputs as readonly string[]).toContain(s.shown);
  });
});

describe("왜 레저관광선인가 · 근거 카드", async () => {
  const { YACHT_BASIS } = await import("./yacht");
  it("모든 근거는 https 원문 링크와 출처가 있고, 가격 · 지어낸 숫자를 쓰지 않음", () => {
    expect(YACHT_BASIS.length).toBe(3);
    for (const b of YACHT_BASIS) {
      expect(b.href).toMatch(/^https:\/\//);
      expect(b.source.length).toBeGreaterThan(0);
      expect(`${b.title} ${b.quote}`).not.toMatch(/\d\s*(원|만|억)|\$|€/);
    }
  });
  it("특구는 '후보 과제'로만 적음(지정됐다고 쓰지 않음)", () => {
    expect(YACHT_BASIS[0].title).toContain("후보 과제");
    expect(YACHT_BASIS.map((b) => b.quote).join(" ")).not.toContain("지정됐");
  });
});
