// 고른 설계 선택을 "설계 의뢰 메모"로 바꿉니다. 화면 없이 테스트합니다(yachtSpec.test.ts).
// - 12-08 현업 재검토: 트윈쉽스는 설계 · 감리를 맡는 쪽이라, 주문 사양이 아니라 선사가 설계 회사에 보낼 메모 형식으로.
//   설계 선택 + 함께 검토할 것 + 선사가 채울 운항 조건(빈칸)을 담습니다.
// - 이 사이트는 연락처를 받지 않으므로, 메모를 글로 복사해 트윈쉽스 공식 문의에 붙여 넣게 돕습니다.
// - 가격 · 납기 · 성능 · 정원 숫자는 넣지 않습니다(지어낸 숫자가 되므로). 운항 조건은 비워 둡니다.
import { BRIEF_CONDITIONS, CHOICE_GROUPS, reviewItems, VESSEL, type YachtChoice } from "./yacht";
import { layoutSummary } from "./yachtLayout";

/** 표의 한 줄: [항목, 값] */
export type SpecRow = [label: string, value: string];
export type SpecSection = { title: string; rows: SpecRow[] };

/** 선사가 채울 칸의 표시 */
export const BLANK = "(선사가 채움)";

/** 글이 길어 표에서 한 줄을 통째로 쓰는 항목 */
export const WIDE_ROWS = new Set(["배", "설계 범위", "배치 요약", "함께 검토할 것"]);

const nameOf = (list: readonly { id: string; name: string }[], id: string) => list.find((x) => x.id === id)?.name ?? "-";

/** 고른 설계 선택 → 메모의 세 묶음 */
export function specSections(c: YachtChoice): SpecSection[] {
  return [
    {
      title: "배 · 설계 범위",
      rows: [
        ["배", `${VESSEL.name} (${VESSEL.kind}, 길이 ${VESSEL.lengthM}m 가정)`],
        ["설계 범위", "기본설계 · 상세설계 · 건조 감리"],
        ["배치 요약", layoutSummary(c)],
      ],
    },
    {
      title: "설계 선택",
      rows: [...CHOICE_GROUPS.map((g): SpecRow => [g.title, nameOf(g.list, c[g.key])]), ["함께 검토할 것", reviewItems(c).join(" / ")]],
    },
    { title: "선사가 채울 운항 조건", rows: BRIEF_CONDITIONS.map((k): SpecRow => [k, BLANK]) },
  ];
}

/** 메모 표의 모든 줄 */
export const specRows = (c: YachtChoice): SpecRow[] => specSections(c).flatMap((s) => s.rows);

/**
 * 문의 글에 붙여 넣을 설계 의뢰 메모. link = 이 기본안을 다시 여는 주소(없으면 줄을 뺌).
 * 받는 쪽이 실제 의뢰로 오해하지 않도록 학습용 초안임을 첫 줄에 적습니다.
 */
export function specText(c: YachtChoice, link?: string): string {
  const lines = ["[전기 레저관광선 · 설계 의뢰 메모] (학습용 개념 기본안에서 만든 초안이에요)"];
  for (const s of specSections(c)) lines.push(`■ ${s.title}`, ...s.rows.map(([k, v]) => `- ${k}: ${v}`));
  if (link) lines.push(`- 다시 보기: ${link}`);
  return lines.join("\n");
}
