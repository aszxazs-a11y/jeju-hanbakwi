"use client";

// 홈: 3D 바다 쇼룸(배 고르기 · 보기 방식 · 돌려 보기 · 설명) → 소개 → 해녀 숫자(공공데이터) → 트윈쉽스는 지금(사업 동향 → 쇼룸 기능으로 연결)
// 톤: 어두운 남청 섹션과 밝은 회청 섹션을 번갈아, 큰 제목 + 고정폭 작은 라벨 + 번호 탭(트윈쉽스 홈페이지 톤 참고)
import { ArrowUpRight, ScanLine, Ship } from "lucide-react";
import { useCallback, useState } from "react";
import { BlueprintDialog } from "@/components/BlueprintDialog";
import { DataSourceNote } from "@/components/DataSourceNote";
import type { ShowroomMode } from "@/components/Showroom";
import { ShowroomPanel } from "@/components/ShowroomPanel";
import { ShowroomView } from "@/components/ShowroomView";
import { btnGhostDark, eyebrow, eyebrowDark, headline } from "@/components/ui";
import { useVessels } from "@/hooks/useVessels";
import { BRAND } from "@/lib/brand";
import { prefetchShip } from "@/lib/shipLoader";
import { LOOKS, type Look } from "@/lib/showroom";
import { TWINSHIPS_NOW, type NowAction, type NowItem } from "@/lib/twinships";

/** 01, 02 … 두 자리 번호 */
const num = (i: number) => String(i + 1).padStart(2, "0");

export default function HomePage() {
  // 서버(GET /vessels)에서 받습니다. 서버에 닿지 못하면 임시 데이터.
  const { vessels, fromServer, error } = useVessels();
  // 쇼룸에 띄운 배. 고르기 전에는 첫 번째 배.
  const [pickedSlug, setPickedSlug] = useState<string | null>(null);
  const current = vessels.find((v) => v.slug === pickedSlug) ?? vessels[0];
  // 외관 / 내부 구조(배를 누르면 내부로), 도면 크게 보기 창
  const [mode, setMode] = useState<ShowroomMode>("outside");
  const [blueprintOpen, setBlueprintOpen] = useState(false);
  const openInside = useCallback(() => setMode("inside"), []);
  const closeBlueprint = useCallback(() => setBlueprintOpen(false), []);
  const [lineA, lineB] = BRAND.headline;
  // 보기 방식: 실물 · 면 · 선 · 점(트윈쉽스의 스캔 → 디지털 트윈 흐름)
  const [look, setLook] = useState<Look>("real");
  // '트윈쉽스는 지금' 카드 → 쇼룸에서 그 배 / 그 보기 방식으로 이어 보기
  const runAction = (a: NowAction) => {
    if (a.kind === "vessel") setPickedSlug(a.slug);
    else setLook(a.look);
    setMode("outside");
    document.getElementById("showroom")?.scrollIntoView({ behavior: "smooth" });
    // 주소의 # 도 바꾸고 알려서 위쪽 메뉴 표시가 '쇼룸'으로 따라오게(Header 가 hashchange 를 들음)
    history.replaceState(null, "", "#showroom");
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  };

  return (
    <div>
      {/* ── 쇼룸(어두운 섹션, 화면 폭 가득): 넓은 화면은 바다 위에 설명이 겹쳐 뜨고, 휴대폰은 바다 아래에 이어집니다 ── */}
      <section id="showroom" aria-label="3D 바다 쇼룸" className="full-bleed -mt-6 scroll-mt-14 bg-night text-mist">
        <div className="relative h-[64vh] min-h-[400px] overflow-hidden md:h-[82vh] md:min-h-[560px]">
          <ShowroomView vessel={current} mode={mode} look={look} onShipClick={openInside} className="h-full w-full" />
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
              <p className="mt-3 max-w-md text-sm text-mist/75">{mode === "inside" ? BRAND.insideHint : BRAND.showroomHint}</p>
              {/* 보기 방식: 실물 → 면 → 선 → 점. 하늘 · 바다 어느 쪽 위에서도 읽히도록 반투명 남청 판 위에 */}
              <div
                role="group"
                aria-label="보기 방식"
                className="pointer-events-auto mt-5 inline-flex rounded-pill border border-white/15 bg-night/65 p-1 shadow-lg backdrop-blur-md"
              >
                {LOOKS.map((l, i) => {
                  const on = look === l.id;
                  return (
                    <button
                      key={l.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setLook(l.id)}
                      className={`flex items-center gap-1.5 rounded-pill px-3 py-1.5 text-[13px] font-semibold transition-colors md:px-4 ${
                        on ? "bg-primary text-ink" : "text-mist/80 hover:bg-white/10 hover:text-mist"
                      }`}
                    >
                      <span className={`font-mono text-[10px] ${on ? "text-ink/60" : "text-mist/45"}`}>{num(i)}</span>
                      {l.hint}
                      <span className={`hidden font-mono text-[10px] tracking-[0.1em] sm:inline ${on ? "text-ink/60" : "text-mist/45"}`}>{l.label}</span>
                    </button>
                  );
                })}
              </div>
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

      {/* ── 02 트윈쉽스는 지금(밝은 섹션): 사업 동향 카드 → 누르면 쇼룸의 관련 배 · 보기 방식으로 ── */}
      <section id="now" aria-label="트윈쉽스는 지금" className="scroll-mt-14 py-14 md:py-20">
        <p className={eyebrow}>02 · TWINSHIPS NOW</p>
        <h2 className={`${headline} mt-4 text-3xl md:text-5xl`}>
          2025 → 2026,
          <br />
          <span className="text-secondary">트윈쉽스가 가는 길.</span>
        </h2>
        <p className="mt-5 max-w-2xl leading-relaxed text-muted">
          목표는 {TWINSHIPS_NOW.mission}. 카드를 누르면 위 쇼룸에서 관련된 배나 보기 방식으로 이어서 볼 수 있어요.
        </p>
        <div className="mt-10 grid gap-10 md:grid-cols-2 md:gap-8">
          {TWINSHIPS_NOW.years.map((y) => (
            <div key={y.year}>
              <div className="flex items-end justify-between border-b-2 border-ink pb-3">
                <span className={`${headline} text-5xl`}>{y.year}</span>
                <span className="pb-1 text-sm font-semibold text-muted">{y.label}</span>
              </div>
              <ul className="mt-4 grid gap-3">
                {y.items.map((item) => (
                  <li key={item.title}>
                    <NowCard item={item} onAction={runAction} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="mt-8 text-xs text-muted">
          출처:{" "}
          <a href={TWINSHIPS_NOW.source} target="_blank" rel="noreferrer" className="font-semibold underline underline-offset-2 hover:text-secondary">
            트윈쉽스 홈페이지
          </a>{" "}
          회사 소개 · 전략 섹션을 요약 ({TWINSHIPS_NOW.checkedAt} 확인)
        </p>
      </section>
    </div>
  );
}

/** 사업 동향 카드. 쇼룸과 이어지는 카드는 카드 전체가 버튼(누를 곳을 크게) */
function NowCard({ item, onAction }: { item: NowItem; onAction: (a: NowAction) => void }) {
  const action = item.action;
  const body = (
    <>
      <span className="inline-flex rounded-pill bg-secondary/10 px-2.5 py-1 font-mono text-[10px] font-semibold tracking-[0.12em] text-secondary">
        {item.tag}
      </span>
      <h3 className="mt-3 text-xl font-bold tracking-[-0.03em] text-ink">{item.title}</h3>
      <p className="mt-2 text-[15px] leading-relaxed text-ink/70">{item.body}</p>
      {action && (
        <span className="mt-4 flex items-center justify-between border-t border-line pt-3 text-sm font-semibold text-secondary">
          <span className="flex items-center gap-2">
            {action.kind === "vessel" ? <Ship size={16} aria-hidden="true" /> : <ScanLine size={16} aria-hidden="true" />}
            쇼룸에서 {action.label}
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-pill border border-line transition-colors group-hover:border-primary group-hover:bg-primary group-hover:text-ink">
            <ArrowUpRight size={16} aria-hidden="true" />
          </span>
        </span>
      )}
    </>
  );
  const box = "block w-full rounded-card border border-line bg-surface p-5 text-left md:p-6";
  if (!action) return <div className={box}>{body}</div>;
  return (
    <button type="button" onClick={() => onAction(action)} className={`group ${box} transition-colors hover:border-secondary hover:bg-white`}>
      {body}
    </button>
  );
}
