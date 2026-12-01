"use client";

// 바다 장면 목록: 배 종류(?vessel=)와 검색어(?q=)를 주소의 쿼리와 항상 맞춥니다.
// → 새로고침하거나 주소를 공유해도 같은 화면이 나옵니다. (탐색 화면과 같은 방식)
import { Suspense } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { DataSourceNote } from "@/components/DataSourceNote";
import { SceneCard } from "@/components/SceneCard";
import { SearchBar } from "@/components/SearchBar";
import { Empty, Loading } from "@/components/States";
import { chip } from "@/components/ui";
import { useSceneData } from "@/hooks/useSceneData";
import { BRAND } from "@/lib/brand";
import { buildQuery } from "@/lib/format";
import { filterScenes } from "@/lib/scenes";

// useSearchParams 를 쓰는 화면은 Suspense 로 감싸야 빌드가 통과합니다.
export default function ScenesPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Scenes />
    </Suspense>
  );
}

function Scenes() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const q = searchParams.get("q") ?? "";
  const vessel = searchParams.get("vessel") ?? "";

  function update(changes: Record<string, string>) {
    router.replace(`${pathname}${buildQuery({ q, vessel, ...changes })}`, { scroll: false });
  }

  // 서버에서 받은 20곳을 화면 쪽 순수 함수로 거릅니다. (서버에 닿지 못하면 임시 데이터)
  const data = useSceneData();
  const vessels = data.vessels;
  const scenes = filterScenes(data.scenes, vessels, { q, vessel });
  const selected = vessels.find((v) => v.slug === vessel);
  const vesselOf = (id: number) => vessels.find((v) => v.id === id);

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold">바다 장면</h1>

      <SearchBar key={q} initial={q} placeholder={BRAND.searchPlaceholder} onSearch={(text) => update({ q: text })} />

      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 py-1" role="group" aria-label="배 종류">
        <button type="button" aria-pressed={!vessel} onClick={() => update({ vessel: "" })} className={chip(!vessel)}>
          전체
        </button>
        {vessels.map((v) => (
          <button
            key={v.slug}
            type="button"
            aria-pressed={vessel === v.slug}
            // 이미 선택된 칩을 다시 누르면 선택이 풀립니다
            onClick={() => update({ vessel: vessel === v.slug ? "" : v.slug })}
            className={chip(vessel === v.slug)}
          >
            {v.name}
          </button>
        ))}
      </div>

      {selected && <p className="rounded-card bg-surface p-4 text-sm leading-relaxed text-muted">{selected.why}</p>}

      {data.loading ? (
        <Loading />
      ) : scenes.length === 0 ? (
        <Empty title="조건에 맞는 장면이 없어요" hint="마을 이름이나 배 종류를 바꿔 보세요." />
      ) : (
        <>
          <p className="text-sm text-muted">총 {scenes.length}곳</p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {scenes.map((scene) => (
              <SceneCard key={scene.id} scene={scene} vessel={vesselOf(scene.vessel_id)} />
            ))}
          </div>
        </>
      )}
      {!data.loading && <DataSourceNote fromServer={data.fromServer} error={data.error} />}
    </div>
  );
}
