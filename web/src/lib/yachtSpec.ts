// 고른 요트를 "사양 요약"으로 바꿉니다. 화면 없이 테스트합니다(yachtSpec.test.ts).
// - 이 사이트는 연락처를 받지 않으므로, 고른 내용을 글로 복사해 트윈쉽스 공식 문의에 붙여 넣게 돕습니다.
// - 가격 · 납기 · 성능은 넣지 않습니다(지어낸 숫자가 되므로). 고른 항목의 이름만 적습니다.
import {
  ACCENT_COLORS,
  CABIN_OPTIONS,
  CUSHION_COLORS,
  DECK_FINISHES,
  ENERGY_OPTIONS,
  GALLEY_OPTIONS,
  hasSlot,
  HULL_COLORS,
  sampleOf,
  STERN_OPTIONS,
  UPPER_OPTIONS,
  type YachtChoice,
} from "./yacht";
import { layoutSummary } from "./yachtLayout";

/** 표의 한 줄: [항목, 고른 것] */
export type SpecRow = [label: string, value: string];

/** 글이 길어 표에서 한 줄을 통째로 쓰는 항목 */
export const WIDE_ROWS = new Set(["기본 모형", "배치 요약"]);

const nameOf = (list: readonly { id: string; name: string }[], id: string) => list.find((x) => x.id === id)?.name ?? "-";

/** 고른 요트 → 사양 표. 그 모형에서 고를 수 없는 항목(단동선의 배치 · 포인트 띠)은 줄을 만들지 않습니다. */
export function specRows(c: YachtChoice): SpecRow[] {
  const sample = sampleOf(c.sample);
  const rows: SpecRow[] = [["기본 모형", `${sample.name} (${sample.kind}, 길이 ${sample.lengthM}m 가정)`]];
  if (sample.layout) {
    rows.push(
      ["배치 요약", layoutSummary(c)],
      ["위층", nameOf(UPPER_OPTIONS, c.upper)],
      ["객실", nameOf(CABIN_OPTIONS, c.cabins)],
      ["주방", nameOf(GALLEY_OPTIONS, c.galley)],
      ["선미", nameOf(STERN_OPTIONS, c.stern)],
      ["에너지", nameOf(ENERGY_OPTIONS, c.energy)],
    );
  }
  rows.push(["선체색", nameOf(HULL_COLORS, c.hull)]);
  if (hasSlot(sample, "accent")) rows.push(["포인트 띠", nameOf(ACCENT_COLORS, c.accent)]);
  rows.push(["쿠션 · 선베드", nameOf(CUSHION_COLORS, c.cushion)], ["갑판 바닥", nameOf(DECK_FINISHES, c.deck)]);
  return rows;
}

/**
 * 문의 글에 붙여 넣을 사양 글. link = 이 요트를 다시 여는 주소(없으면 줄을 뺌).
 * 받는 쪽이 실제 견적 요청으로 오해하지 않도록 학습용 모형임을 첫 줄에 적습니다.
 */
export function specText(c: YachtChoice, link?: string): string {
  const lines = ["[요트 주문제작 · 고른 사양] (학습용 개념 모형에서 고른 내용이에요)", ...specRows(c).map(([k, v]) => `- ${k}: ${v}`)];
  if (link) lines.push(`- 다시 보기: ${link}`);
  return lines.join("\n");
}
