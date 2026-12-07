"use client";

// 홈: 3D 바다 쇼룸(배 고르기 · 돌려 보기 · 설명) → 소개 → 해녀 숫자(공공데이터) → 트윈쉽스는 지금(사업 동향 → 관련 기사 · 공식 자료 링크)
// 톤: 어두운 남청 섹션과 밝은 회청 섹션을 번갈아, 큰 제목 + 고정폭 작은 라벨 + 번호 탭(트윈쉽스 홈페이지 톤 참고)
import { ArrowUpRight, CirclePlay, FileText, Newspaper } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { BlueprintDialog } from "@/components/BlueprintDialog";
import { DataSourceNote } from "@/components/DataSourceNote";
import type { ShowroomMode } from "@/components/Showroom";
import { ShowroomPanel } from "@/components/ShowroomPanel";
import { ShowroomView } from "@/components/ShowroomView";
import { btnGhostDark, btnOutline, eyebrow, eyebrowDark, headline } from "@/components/ui";
import { useVessels } from "@/hooks/useVessels";
import { BRAND } from "@/lib/brand";
import { setChatVessel } from "@/lib/chatVessel";
import { prefetchShip } from "@/lib/shipLoader";
import { useNowItems } from "@/hooks/useNowItems";
import { TWINSHIPS_NOW, groupByYear, type NowItem } from "@/lib/twinships";

/** 01, 02 … 두 자리 번호 */
const num = (i: number) => String(i + 1).padStart(2, "0");

export default function HomePage() {
  // 서버(GET /vessels)에서 받습니다. 서버에 닿지 못하면 임시 데이터.
  const { vessels, fromServer, error } = useVessels();
  // 트윈쉽스 소식 카드: 서버(GET /now, 관리자가 고침). 서버에 닿지 못하면 처음 카드 6장.
  const now = useNowItems();
  const nowYears = groupByYear(now.items);
  // 쇼룸에 띄운 배. 고르기 전에는 첫 번째 배.
  const [pickedSlug, setPickedSlug] = useState<string | null>(null);
  const current = vessels.find((v) => v.slug === pickedSlug) ?? vessels[0];
  // 외관 / 내부 구조(배를 누르면 내부로), 도면 크게 보기 창
  const [mode, setMode] = useState<ShowroomMode>("outside");
  const [blueprintOpen, setBlueprintOpen] = useState(false);
  const openInside = useCallback(() => setMode("inside"), []);
  const closeBlueprint = useCallback(() => setBlueprintOpen(false), []);
  const [lineA, lineB] = BRAND.headline;
  // 오른쪽 아래 챗봇이 "이 배" 를 이 배로 알아듣게 알려 줌(홈을 떠나면 비움)
  const slug = current?.slug;
  const name = current?.name;
  useEffect(() => {
    setChatVessel(slug && name ? { slug, name } : null);
    return () => setChatVessel(null);
  }, [slug, name]);

  return (
    <div>
      {/* ── 쇼룸(어두운 섹션, 화면 폭 가득): 넓은 화면은 바다 위에 설명이 겹쳐 뜨고, 휴대폰은 바다 아래에 이어집니다 ── */}
      <section id="showroom" aria-label="3D 바다 쇼룸" className="full-bleed -mt-6 scroll-mt-14 bg-night text-mist">
        <div className="relative h-[64vh] min-h-[400px] overflow-hidden md:h-[82vh] md:min-h-[560px]">
          <ShowroomView vessel={current} mode={mode} onShipClick={openInside} className="h-full w-full" />
          {/* 밝은 하늘 위에서도 제목이 읽히도록 위쪽 · 아래쪽을 남청으로 살짝 어둡게 */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-linear-to-b from-night/80 to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-linear-to-t from-night/85 to-transparent" />

          <div className="pointer-events-none absolute inset-x-0 top-0">
            <div className="mx-auto max-w-6xl px-4 pt-6 md:pt-10">
              <p className={eyebrowDark}>{BRAND.eyebrow}</p>
              <h1 className={`${headline} mt-3 max-w-[16ch] text-[2.1rem] md:text-6xl`}>
                <span className="block text-mist">{lineA}</span>
                <span className="block text-primary">{lineB}</span>
              </h1>
            </div>
          </div>

          {mode === "inside" && (
            <div className="absolute inset-x-0 bottom-24">
              <div className="mx-auto max-w-6xl px-4">
                <button type="button" onClick={() => setMode("outside")} className={`${btnGhostDark} bg-night/60 backdrop-blur`}>
                  ← 외관으로 돌아가기
                </button>
              </div>
            </div>
          )}

          {/* 배 고르기: 번호 탭. 위쪽 선이 청록이면 지금 보는 배 */}
          <div className="absolute inset-x-0 bottom-0">
            <div role="group" aria-label="배 고르기" className="no-scrollbar mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 pb-4">
              {vessels.map((v, i) => {
                const on = v.slug === current?.slug;
                return (
                  <button
                    key={v.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setPickedSlug(v.slug)}
                    onPointerEnter={() => prefetchShip(v.slug)}
                    onFocus={() => prefetchShip(v.slug)}
                    className={`group min-w-36 flex-1 shrink-0 border-t-2 pt-2 text-left transition-colors ${
                      on ? "border-primary" : "border-white/20 hover:border-white/60"
                    }`}
                  >
                    <span className={`block font-mono text-[10px] tracking-[0.12em] ${on ? "text-primary" : "text-mist/50"}`}>{num(i)}</span>
                    <span className={`block text-sm font-semibold ${on ? "text-mist" : "text-mist/65 group-hover:text-mist"}`}>{v.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* 서버 목록을 기다리지 않고 임시 데이터로 먼저 보여 줍니다(서버가 처음 깨어날 때 수십 초 걸릴 수 있어서) */}
        {current && (
          <div className="md:pointer-events-none md:absolute md:inset-x-0 md:top-14">
            <div className="mx-auto max-w-6xl px-4 pb-6 md:flex md:justify-end md:pb-0 md:pt-6">
              <ShowroomPanel
                vessel={current}
                mode={mode}
                onModeChange={setMode}
                onOpenBlueprint={() => setBlueprintOpen(true)}
                className="md:pointer-events-auto md:max-h-[calc(82vh-8rem)] md:w-80 md:overflow-y-auto"
              />
            </div>
          </div>
        )}
      </section>
      {blueprintOpen && current && <BlueprintDialog vessel={current} onClose={closeBlueprint} />}

      {/* ── 01 소개 · 마을 검색(밝은 섹션) ── */}
      <section className="py-14 md:py-20">
        <p className={eyebrow}>01 · ABOUT</p>
        <h2 className={`${headline} mt-4 text-3xl md:text-5xl`}>
          제주 바다에 필요한
          <br />
          <span className="text-secondary">배 다섯 척.</span>
        </h2>
        <p className="mt-5 max-w-2xl leading-relaxed text-muted">{BRAND.intro}</p>
        <p className="mt-2 font-mono text-[11px] tracking-[0.1em] text-muted">MADE BY {BRAND.author}</p>
        <div className="mt-4">
          <DataSourceNote fromServer={fromServer} error={error} />
        </div>
      </section>

      {/* ── 공공데이터 숫자(어두운 섹션, 화면 폭 가득) — 출처: data/public/README.md ── */}
      <section aria-label="제주 해녀 숫자" className="full-bleed bg-night text-mist">
        <div className="mx-auto max-w-6xl px-4 py-14 md:py-20">
          <p className={eyebrowDark}>PUBLIC DATA → JEJU HAENYEO</p>
          <h2 className={`${headline} mt-4 text-3xl md:text-5xl`}>
            줄어드는 해녀,
            <br />
            <span className="text-primary">배가 도울 수 있는 일.</span>
          </h2>
          <div className="mt-10 grid gap-8 border-t border-white/15 pt-8 md:grid-cols-2">
            <div>
              <p className={`${headline} text-5xl md:text-7xl`}>
                4,011<span className="text-xl font-semibold text-mist/60">명</span>
                <span className="mx-3 text-mist/40">→</span>
                2,371<span className="text-xl font-semibold text-mist/60">명</span>
              </p>
              <p className="mt-2 text-sm text-mist/70">제주 해녀 수, 2016 → 2025 (10년 새 41% 감소)</p>
            </div>
            <div>
              <p className={`${headline} text-5xl text-primary md:text-7xl`}>63%</p>
              <p className="mt-2 text-sm text-mist/70">2025년 해녀 중 70세 이상</p>
            </div>
          </div>
          <p className="mt-8 text-xs text-mist/55">
            출처: 제주특별자치도_해녀인구현황 (공공데이터포털, 2025-12-31 기준)
          </p>
        </div>
      </section>

      {/* ── 02 트윈쉽스는 지금(밝은 섹션): 사업 동향 카드 → 누르면 관련 기사 · 공식 자료가 새 창으로 ── */}
      <section id="now" aria-label="트윈쉽스는 지금" className="scroll-mt-14 py-14 md:py-20">
        <p className={eyebrow}>02 · TWINSHIPS NOW</p>
        <h2 className={`${headline} mt-4 text-3xl md:text-5xl`}>
          2025 → 2026,
          <br />
          <span className="text-secondary">트윈쉽스가 가는 길.</span>
        </h2>
        <p className="mt-5 max-w-2xl leading-relaxed text-muted">
          목표는 {TWINSHIPS_NOW.mission}. 카드를 누르면 관련 기사나 트윈쉽스 공식 자료가, ▶ 버튼을 누르면 트윈쉽스 공식 유튜브 영상이 새 창으로 열려요.
        </p>
        <div className="mt-10 grid gap-10 md:grid-cols-2 md:gap-8">
          {nowYears.length === 0 && <p className="text-sm text-muted">지금 보여 드릴 소식이 없어요.</p>}
          {nowYears.map((y) => (
            <div key={y.year}>
              <div className="flex items-end justify-between border-b-2 border-ink pb-3">
                <span className={`${headline} text-5xl`}>{y.year}</span>
                <span className="pb-1 text-sm font-semibold text-muted">{y.label}</span>
              </div>
              <ul className="mt-4 grid gap-3">
                {y.items.map((item) => (
                  <li key={item.id}>
                    <NowCard item={item} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        {now.hasMore && (
          <div className="mt-8 flex justify-center">
            <button type="button" className={btnOutline} onClick={now.loadMore} disabled={now.loadingMore}>
              {now.loadingMore ? "불러오는 중..." : "소식 더 보기"}
            </button>
          </div>
        )}
        {now.moreError && <p className="mt-3 text-center text-sm text-muted">더 불러오지 못했어요: {now.moreError}</p>}
        <p className="mt-8 text-xs text-muted">
          출처:{" "}
          <a href={TWINSHIPS_NOW.source} target="_blank" rel="noreferrer" className="font-semibold underline underline-offset-2 hover:text-secondary">
            트윈쉽스 홈페이지
          </a>{" "}
          회사 소개 · 전략 섹션을 요약 ({TWINSHIPS_NOW.checkedAt} 확인)
          {!now.fromServer && now.error && " · 서버에 닿지 못해 처음 카드를 보여 주는 중이에요"}
        </p>
      </section>
    </div>
  );
}

/**
 * 사업 동향 카드. 카드 전체가 링크(누를 곳을 크게) — 기사 · 공식 자료를 새 창으로.
 * 공식 영상이 있는 카드는 그 아래에 영상 링크를 하나 더 둡니다. 링크 안에 링크를 넣을 수 없어서,
 * 카드 링크는 ::after 로 카드 전체를 덮고, 영상 링크는 그 위(z-10)에 올려 따로 누르게 합니다.
 */
function NowCard({ item }: { item: NowItem }) {
  const { link, video } = item;
  const news = link.kind === "news";
  const Icon = news ? Newspaper : FileText;
  return (
    <div className="group relative w-full rounded-card border border-line bg-surface p-5 text-left transition-colors hover:border-secondary hover:bg-white md:p-6">
      <span className="inline-flex rounded-pill bg-secondary/10 px-2.5 py-1 font-mono text-[10px] font-semibold tracking-[0.12em] text-secondary">
        {item.tag}
      </span>
      <h3 className="mt-3 text-xl font-bold tracking-[-0.03em] text-ink">{item.title}</h3>
      <p className="mt-2 text-[15px] leading-relaxed text-ink/70">{item.body}</p>
      <a
        href={link.href}
        target="_blank"
        rel="noreferrer"
        className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-3 text-sm font-semibold text-secondary after:absolute after:inset-0 after:rounded-card after:content-['']"
      >
        <span className="flex items-center gap-2">
          <Icon size={16} aria-hidden="true" />
          <span>
            <span className="sr-only">{news ? "관련 기사: " : "공식 자료: "}</span>
            {link.label}
          </span>
        </span>
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-pill border border-line transition-colors group-hover:border-primary group-hover:bg-primary group-hover:text-ink">
          <ArrowUpRight size={16} aria-hidden="true" />
          <span className="sr-only">(새 창)</span>
        </span>
      </a>
      {video && (
        <a
          href={video.href}
          target="_blank"
          rel="noreferrer"
          className="relative z-10 mt-2 inline-flex items-center gap-2 rounded-pill border border-secondary/30 bg-surface px-3 py-1.5 text-xs font-semibold text-secondary transition-colors hover:border-secondary hover:bg-secondary hover:text-surface"
        >
          <CirclePlay size={15} aria-hidden="true" />
          <span>
            <span className="sr-only">공식 영상: </span>
            {video.label}
            <span className="sr-only"> (새 창)</span>
          </span>
        </a>
      )}
    </div>
  );
}
