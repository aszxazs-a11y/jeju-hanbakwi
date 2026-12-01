"use client";

// 홈: 인사 + 마을 검색 → 해녀 숫자(공공데이터) → 특수선 4종 → 바다 장면 미리보기
import { useRouter } from "next/navigation";
import Link from "next/link";
import { DataSourceNote } from "@/components/DataSourceNote";
import { SceneCard } from "@/components/SceneCard";
import { SearchBar } from "@/components/SearchBar";
import { Loading } from "@/components/States";
import { VesselCard } from "@/components/VesselCard";
import { useSceneData } from "@/hooks/useSceneData";
import { BRAND } from "@/lib/brand";
import { buildQuery } from "@/lib/format";
import { countScenesByVessel } from "@/lib/scenes";

export default function HomePage() {
  const router = useRouter();
  // 서버(GET /vessels, /scenes)에서 받습니다. 서버에 닿지 못하면 임시 데이터.
  const { loading, vessels, scenes, fromServer, error } = useSceneData();
  const counts = countScenesByVessel(scenes);
  // 배마다 첫 장면 하나씩 → 홈에서 네 종류가 고루 보이게
  const preview = vessels.map((v) => scenes.find((s) => s.vessel_id === v.id)).filter((s) => s !== undefined);
  const vesselOf = (id: number) => vessels.find((v) => v.id === id);

  return (
    <div className="space-y-8">
      <section className="space-y-4 pt-2">
        <h1 className="text-3xl font-extrabold md:text-4xl">{BRAND.greeting}</h1>
        <p className="max-w-2xl text-muted">{BRAND.intro}</p>
        <p className="text-sm text-muted">만든 사람: {BRAND.author}</p>
        <SearchBar
          placeholder={BRAND.searchPlaceholder}
          onSearch={(q) => router.push(`/scenes${buildQuery({ q })}`)}
        />
      </section>

      {/* 공공데이터에서 바로 뽑은 숫자 (data/public/README.md) */}
      <section aria-label="제주 해녀 숫자" className="rounded-card border border-line bg-surface p-5">
        <p className="text-sm font-semibold text-secondary">공공데이터로 본 제주 바다</p>
        <div className="mt-2 flex flex-wrap items-end gap-x-8 gap-y-3">
          <div>
            <p className="text-3xl font-extrabold">
              4,011<span className="text-base font-semibold text-muted">명</span>
              <span className="mx-2 text-muted">→</span>
              2,371<span className="text-base font-semibold text-muted">명</span>
            </p>
            <p className="text-sm text-muted">제주 해녀 수, 2016 → 2025 (10년 새 41% 감소)</p>
          </div>
          <div>
            <p className="text-3xl font-extrabold text-primary">63%</p>
            <p className="text-sm text-muted">2025년 해녀 중 70세 이상</p>
          </div>
        </div>
        <p className="mt-3 text-xs text-muted">출처: 제주특별자치도_해녀인구현황 (공공데이터포털, 2025-12-31 기준)</p>
      </section>

      {loading ? (
        <Loading />
      ) : (
        <>
          <section aria-label="제주 특수선" className="space-y-3">
            <h2 className="text-lg font-bold">트윈쉽스가 설계하는 제주 특수선</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {vessels.map((vessel) => (
                <VesselCard key={vessel.id} vessel={vessel} sceneCount={counts[vessel.id] ?? 0} />
              ))}
            </div>
          </section>

          <section aria-label="바다 장면 미리보기" className="space-y-3">
            <div className="flex items-baseline justify-between">
              <h2 className="text-lg font-bold">마을 앞바다 장면</h2>
              <Link href="/scenes" className="text-sm font-semibold text-primary hover:underline">
                전체 {scenes.length}곳 보기
              </Link>
            </div>
            <div className="no-scrollbar -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2">
              {preview.map((scene) => (
                <SceneCard key={scene.id} scene={scene} vessel={vesselOf(scene.vessel_id)} className="w-64 shrink-0 snap-start" />
              ))}
            </div>
            <DataSourceNote fromServer={fromServer} error={error} />
          </section>
        </>
      )}
    </div>
  );
}
