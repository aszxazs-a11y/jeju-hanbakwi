"use client";

// 전기 레저관광선 설계 기본안 화면의 몸통(12-08 현업 재검토로 설계 회사 관점):
//   3D + 설계 옵션 → 왜 레저관광선인가(근거 카드) → 배치도(기본설계 산출물)
//   → 설계는 이렇게 진행돼요(단계 · 산출물) → 설계 의뢰 메모(선사가 채울 빈칸) → 트윈쉽스 문의(크게)
// 웹 /yacht 와 앱 웹뷰용 /embed/yacht 가 같은 몸통을 씁니다(한 번만 만들어 함께 씀).
// - 고른 값은 주소(?up=&seat=&board=&charge=)에 담아 새로고침해도 그대로 남게 합니다.
// - 주문서 · 연락처 입력은 만들지 않습니다(개인정보를 받지 않음). 설계 의뢰 메모를 글로 복사해 트윈쉽스 공식 문의에 붙여 넣게 합니다.
import { ArrowUpRight, CirclePlay } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { YachtOptions } from "@/components/YachtOptions";
import { YachtPlan } from "@/components/YachtPlan";
import { YachtSpec } from "@/components/YachtSpec";
import { YachtStudioView } from "@/components/YachtStudioView";
import { eyebrow, eyebrowDark, headline } from "@/components/ui";
import { YACHT } from "@/lib/brand";
import type { StudioView } from "@/components/YachtStudio";
import { choiceQuery, DESIGN_STAGES, isInteriorChange, parseChoice, STAGE_LINKS, YACHT_BASIS, YACHT_CTA, type YachtChoice } from "@/lib/yacht";

// 좁은 화면: 카드를 세로로 쌓으면 화면 몇 장을 내려가야 해서, 옆으로 넘기는 한 줄(다음 카드가 살짝 보이게)로. 넓은 화면은 격자.
const swipeRow = (cols: string) =>
  `no-scrollbar -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 md:mx-0 md:grid md:overflow-visible md:px-0 md:pb-0 ${cols}`;
const swipeCard = "w-[82%] shrink-0 snap-start md:w-auto";

export function YachtScreen() {
  const params = useSearchParams();
  const [choice, setChoice] = useState<YachtChoice>(() => parseChoice((k) => params.get(k)));
  // 3D 보기: 외관 / 실내 배치. 실내 좌석을 고르면 실내 배치로, 겉에서 보이는 것(위층 · 승하선 · 충전구)을 고르면 외관으로 바로 바뀜
  const [view, setView] = useState<StudioView>("outside");
  const [lineA, lineB] = YACHT.headline;
  const [ctaA, ctaB] = YACHT.ctaTitle;

  function update(next: Partial<YachtChoice>) {
    const c = { ...choice, ...next };
    setChoice(c);
    setView(isInteriorChange(next) ? "layout" : "outside");
    // 화면을 다시 불러오지 않고 주소만 바꿈(뒤로 가기 기록도 쌓지 않음)
    window.history.replaceState(null, "", choiceQuery(c));
  }

  return (
    <div>
      {/* ── 꾸미기(어두운 섹션, 화면 폭 가득) ── */}
      <section aria-label="전기 레저관광선 설계 선택" className="full-bleed -mt-6 bg-night text-mist">
        <div className="mx-auto max-w-6xl px-4 pb-5 pt-6 md:pb-6 md:pt-12">
          <p className={eyebrowDark}>{YACHT.eyebrow}</p>
          <h1 className={`${headline} mt-3 text-[2.1rem] md:text-6xl`}>
            <span className="block text-mist">{lineA}</span>
            <span className="block text-primary">{lineB}</span>
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-mist/80 md:text-base">{YACHT.intro}</p>
          <p className="mt-3 inline-block rounded-pill border border-white/20 px-3 py-1 text-[11px] text-mist/75">{YACHT.note}</p>
        </div>
        {/* 3D 배는 위에 붙어 계속 보이게(sticky). 좁은 화면에서는 옵션 칸이 3D 아래에 오므로, 붙여 두지 않으면 옵션을 눌러도 배가 화면 밖이라 바뀌는 게 안 보임.
            붙는 높이는 위쪽 메뉴 아래(--sticky-top, 앱 웹뷰는 메뉴가 없어 0) */}
        <div className="mx-auto grid max-w-6xl gap-4 px-4 pb-12 md:grid-cols-[1fr_340px] md:items-start">
          <YachtStudioView
            choice={choice}
            view={view}
            onView={setView}
            className="sticky top-[var(--sticky-top,57px)] z-10 h-[36svh] min-h-[240px] overflow-hidden rounded-card border border-white/10 shadow-lg shadow-night md:top-20 md:h-[min(600px,calc(100vh-6rem))] md:shadow-none"
          />
          <YachtOptions choice={choice} onChange={update} />
        </div>
      </section>

      {/* ── 왜 레저관광선인가: 개인 요트 대신 이 배를 그리는 근거(원문 링크만) ── */}
      <section aria-label={YACHT.basisTitle} className="pt-14 md:pt-20">
        <p className={eyebrow}>{YACHT.basisEyebrow}</p>
        <h2 className={`${headline} mt-4 text-3xl md:text-5xl`}>{YACHT.basisTitle}</h2>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink/80">{YACHT.basisBody}</p>
        <ul className={`mt-6 ${swipeRow("md:grid-cols-3")}`}>
          {YACHT_BASIS.map((b) => (
            <li key={b.title} className={swipeCard}>
              <a
                href={b.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex h-full flex-col rounded-card border border-line bg-surface p-4 transition-colors hover:border-secondary"
              >
                <span className="text-[11px] font-semibold text-secondary">{b.source}</span>
                <span className="mt-2 font-bold text-ink">{b.title}</span>
                <span className="mt-1 flex-1 text-sm leading-relaxed text-ink/75">{b.quote}</span>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-secondary">
                  원문 열기 <ArrowUpRight size={14} aria-hidden="true" />
                </span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      {/* ── 배치도(GA): 현업 설계 자료처럼 층별 2D 평면. 고른 구성이 바로 바뀌어 그려짐 ── */}
      <section aria-label="배치도" className="pt-14 md:pt-20">
        <p className={eyebrow}>GENERAL ARRANGEMENT</p>
        <h2 className={`${headline} mt-4 text-3xl md:text-5xl`}>배치도</h2>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink/80">
          기본설계에서 가장 먼저 나오는 산출물인 일반배치도(GA) 형식이에요. 위층 · 주갑판 · 선체 세 장에 위에서 정한 설계 선택이 그대로 그려져요.
        </p>
        <div className="mt-6">
          <YachtPlan choice={choice} />
        </div>
      </section>

      {/* ── 설계는 이렇게 진행돼요: 단계마다 설계 회사가 내놓는 것(이 페이지가 보여 주는 것은 표시) ── */}
      <section aria-label={YACHT.stagesTitle} className="pt-14 md:pt-20">
        <p className={eyebrow}>{YACHT.stagesEyebrow}</p>
        <h2 className={`${headline} mt-4 text-3xl md:text-5xl`}>{YACHT.stagesTitle}</h2>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink/80">{YACHT.stagesBody}</p>
        <ol className={`mt-6 ${swipeRow("md:grid-cols-4")}`}>
          {DESIGN_STAGES.map((s, i) => (
            <li key={s.name} className={`flex flex-col rounded-card border border-line bg-surface p-4 ${swipeCard}`}>
              <p className="font-mono text-[11px] text-secondary">STEP {i + 1}</p>
              <p className="mt-1 text-lg font-extrabold text-ink">{s.name}</p>
              <p className="text-xs text-muted">{s.when}</p>
              <ul className="mt-3 space-y-1 text-sm text-ink/80">
                {s.outputs.map((o) => (
                  <li key={o} className="flex gap-1.5">
                    <span aria-hidden="true" className="text-secondary">·</span>
                    <span>
                      {o}
                      {o === s.shown && <span className="ml-1.5 rounded-pill bg-secondary/15 px-1.5 py-px text-[10px] font-semibold text-secondary">이 페이지 배치도</span>}
                    </span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
        <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
          {STAGE_LINKS.map((l) => (
            <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-secondary underline-offset-2 hover:underline">
              {l.label} <ArrowUpRight size={12} aria-hidden="true" />
            </a>
          ))}
        </p>
      </section>

      {/* ── 설계 의뢰 메모: 선사가 설계 회사에 보낼 메모(빈칸 포함) + 복사 ── */}
      <section aria-label={YACHT.briefTitle} className="pt-14 md:pt-20">
        <p className={eyebrow}>{YACHT.briefEyebrow}</p>
        <h2 className={`${headline} mt-4 text-3xl md:text-5xl`}>{YACHT.briefTitle}</h2>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink/80">{YACHT.briefBody}</p>
        <div className="mt-6">
          {/* key: 고른 것이 바뀌면 '복사했어요' 안내를 처음으로 되돌림 */}
          <YachtSpec key={choiceQuery(choice)} choice={choice} />
        </div>
      </section>

      {/* ── 트윈쉽스 문의(크게): 이 화면의 끝. 실제 상담은 공식 홈페이지로 ── */}
      <section aria-label="트윈쉽스에 문의하기" className="py-16 md:py-24">
        <p className={eyebrow}>{YACHT.ctaEyebrow}</p>
        <h2 className={`${headline} mt-4 text-3xl md:text-6xl`}>
          <span className="block">{ctaA}</span>
          <span className="block text-secondary">{ctaB}</span>
        </h2>
        <p className="mt-5 max-w-2xl text-base leading-relaxed text-ink/85 md:text-lg">{YACHT.ctaBody}</p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
          <a
            href={YACHT_CTA.contact.href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-pill bg-primary px-8 py-4 text-base font-bold text-ink transition-colors hover:bg-primary-dark md:text-lg"
          >
            {YACHT_CTA.contact.label} <ArrowUpRight size={20} aria-hidden="true" />
          </a>
          <a
            href={YACHT_CTA.video.href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-pill border border-ink/25 px-6 py-4 text-sm font-semibold text-ink transition-colors hover:border-ink"
          >
            <CirclePlay size={18} aria-hidden="true" /> {YACHT_CTA.video.label}
          </a>
        </div>
        <p className="mt-4 text-xs text-muted">{YACHT.ctaNote}</p>
      </section>
    </div>
  );
}
