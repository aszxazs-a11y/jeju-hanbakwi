// 트윈쉽스 사업 방향(2025 → 2026)을 홈 "트윈쉽스는 지금" 섹션에 보여 주는 데이터.
// 출처: 트윈쉽스 홈페이지의 회사 소개 · 전략 섹션을 직접 읽고 우리 말로 짧게 정리했습니다(원문을 그대로 옮기지 않음).
// 회사 사정은 바뀔 수 있으므로 화면에 "확인한 날짜"를 함께 보여 줍니다. 바뀌면 이 파일만 고치세요.
import type { Look } from "./showroom";

/** 카드를 누르면 쇼룸에서 이어서 볼 것: 그 배 보기 / 보기 방식 바꾸기 */
export type NowAction = { kind: "vessel"; slug: string; label: string } | { kind: "look"; look: Look; label: string };

export type NowItem = { tag: string; title: string; body: string; action?: NowAction };

export const TWINSHIPS_NOW = {
  source: "https://www.twinships.co.kr/",
  checkedAt: "2026-12-02",
  mission: "중소 조선 산업의 디지털 전환",
  years: [
    {
      year: "2025",
      label: "기반을 쌓은 해",
      items: [
        {
          tag: "PORTFOLIO",
          title: "특수목적 선박으로 확장",
          body: "잠수지원 고속단정, 방산 선박, 해상풍력 인력이송선(CTV), 부유물 처리선, 해녀지원선을 개발했어요.",
          action: { kind: "vessel", slug: "wind_ctv", label: "인력이송선 보기" },
        },
        {
          tag: "CONTRACT",
          title: "선박 안전 기술 계약",
          body: "한국해양교통안전공단(KOMSA)과 알루미늄 어선 구조강도 검토, 선박 설계 · 복원성 계산 기술 계약을 맺었어요.",
          action: { kind: "look", look: "line", label: "선으로 구조 보기" },
        },
        {
          tag: "AI R&D",
          title: "사진을 3D 로, Scan-to-3D",
          body: "사진을 3D 모델로 자동으로 바꾸는 AI 를 연구하고 있어요(목표 대비 절반 달성).",
          action: { kind: "look", look: "point", label: "점 구름으로 보기" },
        },
      ],
    },
    {
      year: "2026",
      label: "실행으로 옮기는 해",
      items: [
        {
          tag: "SPECIAL VESSEL",
          title: "특수선 · 방산 수주",
          body: "해녀지원선과 방위사업처럼 난도 높은 특수선을 기획하고 설계해요.",
          action: { kind: "vessel", slug: "haenyeo_support", label: "해녀작업지원선 보기" },
        },
        {
          tag: "AI & SAFETY",
          title: "AI 도면 · 안전 점검",
          body: "사진 기반 3D 도면 자동 생성, 사업계획서 작성 · 법규 점검 자동화, 안전성 시뮬레이션을 상용화하려 해요.",
          action: { kind: "look", look: "surface", label: "면으로 형상 보기" },
        },
        {
          tag: "JEJU",
          title: "제주 전기선박 특구",
          body: "해양레저선박 부문 특구사업자로 전기추진 선박의 실증과 보급을 이끌어요.",
          action: { kind: "vessel", slug: "electric_yacht", label: "전기추진 레저선 보기" },
        },
      ],
    },
  ] satisfies { year: string; label: string; items: NowItem[] }[],
};
