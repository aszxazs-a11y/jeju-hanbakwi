// 여러 화면에서 반복해서 쓰는 Tailwind 클래스 묶음. 버튼·칩 모양을 바꾸려면 여기만 고치세요.
// 톤: 트윈쉽스 홈페이지처럼 단정하게 — 각진 카드, 가는 선, 1px 테두리 알약 버튼, 그림자 없음.

const base =
  "inline-flex items-center justify-center gap-2 rounded-pill px-5 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50";

/** 청록으로 채운 버튼. 청록 위 흰 글자는 잘 안 읽혀서 글자는 짙은 남청 */
export const btnPrimary = `${base} bg-primary text-ink hover:bg-primary-dark`;
/** 밝은 바탕 위 테두리 버튼 */
export const btnOutline = `${base} border border-ink/25 bg-transparent text-ink hover:border-ink`;
/** 어두운 바탕 위 테두리 버튼 */
export const btnGhostDark = `${base} border border-white/35 bg-transparent text-mist hover:border-primary hover:text-primary`;

/** 칩(테마·필터 선택). selected 면 청록으로 채워집니다. */
export function chip(selected: boolean) {
  return `inline-flex shrink-0 items-center rounded-pill border px-4 py-2 text-sm font-medium transition-colors ${
    selected ? "border-primary bg-primary text-ink" : "border-line bg-surface text-ink hover:border-secondary"
  }`;
}

export const card = "rounded-card border border-line bg-surface";
export const inputClass =
  "w-full rounded-pill border border-line bg-surface px-4 py-2.5 text-sm placeholder:text-muted";

/** 작은 고정폭 라벨(앞에 가는 선): "—— JEJU VESSELS → 3D SHOWROOM". 어두운 바탕에서는 eyebrowDark */
const eyebrowBase =
  "flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.14em] before:h-px before:w-8 before:content-['']";
export const eyebrow = `${eyebrowBase} text-secondary before:bg-secondary`;
export const eyebrowDark = `${eyebrowBase} text-primary before:bg-primary`;

/** 섹션 큰 제목: 굵고 촘촘한 자간 */
export const headline = "font-bold leading-[1.05] tracking-[-0.045em]";
