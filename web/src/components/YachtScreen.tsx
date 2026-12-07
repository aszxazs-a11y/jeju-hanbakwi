"use client";

// 요트 주문제작 화면의 몸통: 3D 요트 + 고르기 칸 → 배치도 → 고른 사양 → 트윈쉽스 문의(크게)
// 웹 /yacht 와 앱 웹뷰용 /embed/yacht 가 같은 몸통을 씁니다(한 번만 만들어 함께 씀).
// - 고른 값은 주소(?s=&hull=…)에 담아 새로고침해도 그대로 남게 합니다.
// - 주문서 · 연락처 입력은 만들지 않습니다(개인정보를 받지 않음). 고른 사양을 글로 복사해 트윈쉽스 공식 문의에 붙여 넣게 합니다.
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
import { choiceQuery, isInteriorChange, normalizeChoice, parseChoice, sampleOf, YACHT_CTA, type YachtChoice } from "@/lib/yacht";

export function YachtScreen() {
  const params = useSearchParams();
  const [choice, setChoice] = useState<YachtChoice>(() => parseChoice((k) => params.get(k)));
  // 3D 보기: 외관 / 실내 배치. 객실 · 주방 · 발전기를 고르면 실내 배치로, 겉모습을 고르면 외관으로 바로 바뀜
  const [view, setView] = useState<StudioView>("outside");
  const [lineA, lineB] = YACHT.headline;
  const [ctaA, ctaB] = YACHT.ctaTitle;

  function update(next: Partial<YachtChoice>) {
    const c = normalizeChoice({ ...choice, ...next });
    setChoice(c);
    if (!sampleOf(c.sample).layout) setView("outside");
    else if (isInteriorChange(next)) setView("layout");
    else if ("upper" in next || "stern" in next || "energy" in next) setView("outside");
    // 화면을 다시 불러오지 않고 주소만 바꿈(뒤로 가기 기록도 쌓지 않음)
    window.history.replaceState(null, "", choiceQuery(c));
  }

  return (
    <div>
      {/* ── 꾸미기(어두운 섹션, 화면 폭 가득) ── */}
      <section aria-label="요트 꾸미기" className="full-bleed -mt-6 bg-night text-mist">
        <div className="mx-auto max-w-6xl px-4 pb-6 pt-8 md:pt-12">
          <p className={eyebrowDark}>{YACHT.eyebrow}</p>
          <h1 className={`${headline} mt-3 text-[2.1rem] md:text-6xl`}>
            <span className="block text-mist">{lineA}</span>
            <span className="block text-primary">{lineB}</span>
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-mist/80 md:text-base">{YACHT.intro}</p>
          <p className="mt-3 inline-block rounded-pill border border-white/20 px-3 py-1 text-[11px] text-mist/75">{YACHT.note}</p>
        </div>
        {/* 넓은 화면: 고르기 칸이 길어 내려가도 3D 요트는 위에 붙어 계속 보이게(sticky) */}
        <div className="mx-auto grid max-w-6xl gap-4 px-4 pb-12 md:grid-cols-[1fr_340px] md:items-start">
          <YachtStudioView
            choice={choice}
            view={view}
            onView={setView}
            className="h-[50vh] min-h-[320px] overflow-hidden rounded-card border border-white/10 md:sticky md:top-20 md:h-[min(600px,calc(100vh-6rem))]"
          />
          <YachtOptions choice={choice} onChange={update} />
        </div>
      </section>

      {/* ── 배치도(GA): 현업 판매 · 상담 자료처럼 층별 2D 평면. 고른 배치가 바로 바뀌어 그려짐(쌍동선만) ── */}
      {sampleOf(choice.sample).layout && (
        <section aria-label="배치도" className="pt-14 md:pt-20">
          <p className={eyebrow}>GENERAL ARRANGEMENT</p>
          <h2 className={`${headline} mt-4 text-3xl md:text-5xl`}>배치도</h2>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink/80">
            요트 회사가 &lsquo;배치 옵션&rsquo;을 보여 줄 때 쓰는 층별 평면도 형식이에요. 위에서 고른 객실 · 주방 · 선미가 그대로 그려져요.
          </p>
          <div className="mt-6">
            <YachtPlan choice={choice} />
          </div>
        </section>
      )}

      {/* ── 고른 사양: 문의할 때 붙여 넣을 수 있게 한눈에 + 복사 ── */}
      <section aria-label="고른 사양" className="pt-14 md:pt-20">
        <p className={eyebrow}>YOUR SPECIFICATION</p>
        <h2 className={`${headline} mt-4 text-3xl md:text-5xl`}>고른 사양</h2>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink/80">
          위에서 고른 내용을 한눈에 정리했어요. &lsquo;사양 복사&rsquo;를 누르면 글로 복사되어, 트윈쉽스에 문의할 때 그대로 붙여 넣을 수 있어요.
        </p>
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
