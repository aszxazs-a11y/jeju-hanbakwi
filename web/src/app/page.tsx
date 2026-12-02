"use client";

// 홈: 3D 바다 쇼룸(배 고르기 · 돌려 보기 · 설명) → 소개 · 마을 검색 → 해녀 숫자(공공데이터) → 바다 장면 미리보기
// 톤: 어두운 남청 섹션과 밝은 회청 섹션을 번갈아, 큰 제목 + 고정폭 작은 라벨 + 번호 탭(트윈쉽스 홈페이지 톤 참고)
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useCallback, useState } from "react";
import { BlueprintDialog } from "@/components/BlueprintDialog";
import { DataSourceNote } from "@/components/DataSourceNote";
import type { ShowroomMode } from "@/components/Showroom";
import { SceneCard } from "@/components/SceneCard";
import { SearchBar } from "@/components/SearchBar";
import { ShowroomPanel } from "@/components/ShowroomPanel";
import { ShowroomView } from "@/components/ShowroomView";
import { Loading } from "@/components/States";
import { btnGhostDark, eyebrow, eyebrowDark, headline } from "@/components/ui";
import { useSceneData } from "@/hooks/useSceneData";
import { BRAND } from "@/lib/brand";
import { buildQuery } from "@/lib/format";

/** 01, 02 … 두 자리 번호 */
const num = (i: number) => String(i + 1).padStart(2, "0");

export default function HomePage() {
  const router = useRouter();
  // 서버(GET /vessels, /scenes)에서 받습니다. 서버에 닿지 못하면 임시 데이터.
  const { loading, vessels, scenes, fromServer, error } = useSceneData();
  // 배마다 첫 장면 하나씩 → 홈에서 종류가 고루 보이게
  const preview = vessels.map((v) => scenes.find((s) => s.vessel_id === v.id)).filter((s) => s !== undefined);
  const vesselOf = (id: number) => vessels.find((v) => v.id === id);
  // 쇼룸에 띄운 배. 고르기 전에는 첫 번째 배.
  const [pickedSlug, setPickedSlug] = useState<string | null>(null);
  const current = vessels.find((v) => v.slug === pickedSlug) ?? vessels[0];
  // 외관 / 내부 구조(배를 누르면 내부로), 도면 크게 보기 창
  const [mode, setMode] = useState<ShowroomMode>("outside");
  const [blueprintOpen, setBlueprintOpen] = useState(false);
  const openInside = useCallback(() => setMode("inside"), []);
  const closeBlueprint = useCallback(() => setBlueprintOpen(false), []);
  const [lineA, lineB] = BRAND.headline;

  return (
    <div>
      {/* ── 쇼룸(어두운 섹션, 화면 폭 가득): 넓은 화면은 바다 위에 설명이 겹쳐 뜨고, 휴대폰은 바다 아래에 이어집니다 ── */}
      <section aria-label="3D 바다 쇼룸" className="full-bleed -mt-6 bg-night text-mist">
        <div className="relative h-[64vh] min-h-[400px] overflow-hidden md:h-[82vh] md:min-h-[560px]">
          <ShowroomView vessel={loading ? undefined : current} mode={mode} onShipClick={openInside} className="h-full w-full" />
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

        {loading ? (
          <div className="mx-auto max-w-6xl px-4 py-6">
            <Loading />
          </div>
        ) : (
          current && (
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
          )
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
        <div className="mt-6 max-w-xl">
          <SearchBar placeholder={BRAND.searchPlaceholder} onSearch={(q) => router.push(`/scenes${buildQuery({ q })}`)} />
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
          <p className="mt-8 font-mono text-[10px] tracking-[0.08em] text-mist/50">
            출처: 제주특별자치도_해녀인구현황 (공공데이터포털, 2025-12-31 기준)
          </p>
        </div>
      </section>

      {/* ── 02 바다 장면 미리보기(밝은 섹션). 불러오는 중 표시는 위 쇼룸 자리에 한 번만 ── */}
      {!loading && (
        <section aria-label="바다 장면 미리보기" className="py-14 md:py-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className={eyebrow}>02 · FIELD</p>
              <h2 className={`${headline} mt-4 text-3xl md:text-5xl`}>
                이 배들이 일할
                <br />
                <span className="text-secondary">제주 앞바다.</span>
              </h2>
            </div>
            <Link href="/scenes" className="font-mono text-xs tracking-[0.1em] text-secondary hover:underline">
              전체 {scenes.length}곳 보기 ↘
            </Link>
          </div>
          <div className="no-scrollbar -mx-4 mt-8 flex snap-x gap-4 overflow-x-auto px-4 pb-2">
            {preview.map((scene) => (
              <SceneCard key={scene.id} scene={scene} vessel={vesselOf(scene.vessel_id)} className="w-64 shrink-0 snap-start" />
            ))}
          </div>
          <div className="mt-3">
            <DataSourceNote fromServer={fromServer} error={error} />
          </div>
        </section>
      )}
    </div>
  );
}
