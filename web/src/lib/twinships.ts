// 트윈쉽스 사업 방향(2025 → 2026)을 홈 "트윈쉽스는 지금" 섹션에 보여 주는 데이터.
// 출처: 트윈쉽스 홈페이지의 회사 소개 · 전략 섹션을 직접 읽고 우리 말로 짧게 정리했습니다(원문을 그대로 옮기지 않음).
// 12-07 부터 카드는 서버(GET /now, DB now_items)에서 받고, 관리자가 /admin 에서 고칩니다.
// 이 파일의 카드 6장은 "처음 카드"이자 서버에 닿지 못할 때 보여 줄 임시 데이터입니다(supabase/migrations/004_admin.sql 과 같은 내용).

/**
 * 카드를 누르면 새 창으로 여는 관련 자료.
 * - news: 트윈쉽스가 직접 나오는 기사만 씁니다(협력사만 나오는 기사는 오해를 부를 수 있어 넣지 않음).
 * - official: 기사가 없으면 공식 홈페이지에서 그 내용이 적힌 부분(#제목 id)으로 바로 갑니다.
 * - video: 트윈쉽스 공식 유튜브(@DTwinships)에 회사가 직접 올린 영상. 카드의 두 번째 링크로만 씁니다.
 */
export type NowLink = { href: string; kind: "news" | "official" | "video"; label: string };

/** link = 카드를 누르면 여는 자료, video = 그 아래 따로 누르는 공식 영상(있을 때만) */
export type NowItem = { tag: string; title: string; body: string; link: NowLink; video?: NowLink | null };

/** 서버(GET /now)가 주는 카드: 번호(id)와 연도(year)가 붙습니다. docs/api.md 의 NowItem */
export type NowEntry = NowItem & { id: number; year: string; video: NowLink | null };

/** 해마다 붙이는 짧은 설명. 새 해의 카드가 생기면 여기에 한 줄 더합니다(없으면 연도만 보임). */
export const YEAR_LABELS: Record<string, string> = { "2025": "기반을 쌓은 해", "2026": "실행으로 옮기는 해" };

/** 트윈쉽스 공식 유튜브 영상 (2026-12-04 영상 페이지에서 제목 · 채널 확인, docs/research/youtube-findings.md) */
export const VIDEO = {
  // 중소조선연구원 장비 x 트윈쉽스 핸드헬드 3D 스캐너 역설계 소개. 홈페이지의 '사진 → 3D AI' 와는 다른 기술이라 이름표에 '3D 스캔 역설계'라고 적음
  scan: { href: "https://www.youtube.com/watch?v=r0sW7Cnl2Ow", kind: "video", label: "트윈쉽스 유튜브 · 3D 스캔 역설계 영상 (2025년 8월)" },
  // 완전 전기추진 쌍동선 요트 BETA 6 홍보 영상. 특구 사업 영상은 아니고 전기추진 선박 설계 결과물
  beta6: { href: "https://www.youtube.com/watch?v=TE3-qnhdssw", kind: "video", label: "트윈쉽스 유튜브 · 전기추진 쌍동선 BETA 6 (2024년 5월)" },
} satisfies Record<string, NowLink>;

export const SITE = "https://www.twinships.co.kr/";
/** 공식 홈페이지 '2025 → 2026 전략' 부분: 계약 · AI · 특구 원문이 여기에 있음 */
const STRATEGY: NowLink = { href: `${SITE}#strategy-title`, kind: "official", label: "공식 홈페이지 · 2025 → 2026 전략" };

export const TWINSHIPS_NOW = {
  source: SITE,
  checkedAt: "2026-12-03",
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
          link: { href: `${SITE}#jeju-title`, kind: "official", label: "공식 홈페이지 · 제주의 특수목적 선박" },
        },
        {
          tag: "CONTRACT",
          title: "선박 안전 기술 계약",
          body: "한국해양교통안전공단(KOMSA)과 알루미늄 어선 구조강도 검토, 선박 설계 · 복원성 계산 기술 계약을 맺었어요.",
          link: STRATEGY,
        },
        {
          tag: "AI R&D",
          title: "사진을 3D 로, Scan-to-3D",
          body: "사진을 3D 모델로 자동으로 바꾸는 AI 를 연구하고 있어요(목표 대비 절반 달성).",
          link: STRATEGY,
          video: VIDEO.scan,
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
          // 트윈쉽스 대표가 해녀선용 전기선박을 이야기한 인터뷰(제11회 국제 e-모빌리티엑스포, 2024-05-03)
          link: {
            href: "https://www.energydaily.co.kr/news/articleView.html?idxno=146131",
            kind: "news",
            label: "에너지데일리 · 해녀선 전기선박 인터뷰 (2024-05-03)",
          },
        },
        {
          tag: "AI & SAFETY",
          title: "AI 도면 · 안전 점검",
          body: "사진 기반 3D 도면 자동 생성, 사업계획서 작성 · 법규 점검 자동화, 안전성 시뮬레이션을 상용화하려 해요.",
          link: STRATEGY,
        },
        {
          tag: "JEJU",
          title: "제주 전기선박 특구",
          body: "해양레저선박 부문 특구사업자로 전기추진 선박의 실증과 보급을 이끌어요.",
          link: STRATEGY,
          video: VIDEO.beta6,
        },
      ],
    },
  ] satisfies { year: string; label: string; items: NowItem[] }[],
};

/** 서버에 닿지 못할 때 쓰는 처음 카드 6장. 번호는 DB 와 같은 1~6. */
export const FALLBACK_NOW: NowEntry[] = TWINSHIPS_NOW.years
  .flatMap((y) => y.items.map((item) => ({ ...item, year: y.year, video: item.video ?? null })))
  .map((item, i) => ({ ...item, id: i + 1 }));

export type NowYear = { year: string; label: string; items: NowEntry[] };

/** 카드를 연도별로 묶습니다. 연도는 오래된 해부터, 한 해 안에서는 받은 순서(번호 순) 그대로. */
export function groupByYear(items: NowEntry[]): NowYear[] {
  const years = [...new Set(items.map((item) => item.year))].sort();
  return years.map((year) => ({
    year,
    label: YEAR_LABELS[year] ?? "",
    items: items.filter((item) => item.year === year),
  }));
}
