"use client";

// 장면 상세: 배 그림 → 마을 · 지역 → 제목 → 한 줄 → 이 배는(하는 일 · 왜 필요한가 · 가정 치수) → 위치 · 출처
import Link from "next/link";
import { useParams } from "next/navigation";
import { ExternalLink, FileText, MapPin } from "lucide-react";
import { DataSourceNote } from "@/components/DataSourceNote";
import { SpotImage } from "@/components/SpotImage";
import { Empty, Loading } from "@/components/States";
import { btnOutline } from "@/components/ui";
import { useSceneData } from "@/hooks/useSceneData";
import { formatAssumedSize, formatLatLng } from "@/lib/scenes";

export default function SceneDetailPage() {
  const params = useParams<{ id: string }>();
  // 서버에서 받은 목록에서 찾습니다. (서버에 닿지 못하면 임시 데이터)
  const data = useSceneData();
  const scene = data.scenes.find((s) => String(s.id) === params.id);
  const vessel = scene ? data.vessels.find((v) => v.id === scene.vessel_id) : undefined;

  if (data.loading) return <Loading />;
  if (!scene || !vessel) {
    return <Empty title="이 장면을 찾을 수 없어요" hint="주소가 틀렸거나 없는 장면일 수 있어요." />;
  }

  const size = formatAssumedSize(vessel);

  return (
    <article className="mx-auto max-w-3xl space-y-6">
      <figure className="space-y-1.5">
        <SpotImage imageUrl={scene.image_url} title={vessel.name} tags={["바다"]} className="aspect-5/3 w-full rounded-card" />
        {scene.image_credit && <figcaption className="text-xs text-muted">그림: {scene.image_credit}</figcaption>}
      </figure>

      <div className="space-y-2">
        <div className="flex items-center gap-2 text-sm text-muted">
          <span>{scene.port_name}</span>
          <span aria-hidden="true">·</span>
          <span>{scene.area}</span>
        </div>
        <h1 className="text-3xl font-extrabold">{scene.title}</h1>
        <p className="text-lg text-muted">{scene.one_liner}</p>
      </div>

      <section aria-label="이 배는" className="space-y-3 rounded-card border border-line bg-surface p-5">
        <h2 className="text-lg font-bold">{vessel.name}</h2>
        <p>{vessel.role}</p>
        <p className="rounded-card bg-sand p-3 text-sm leading-relaxed">
          <span className="font-semibold text-secondary">왜 필요한가 · </span>
          {vessel.why}
        </p>
        {size && <p className="text-sm text-muted">개념 치수: {size}</p>}
        <div className="flex flex-wrap gap-2 pt-1">
          {/* 도면 보기는 3D 모델이 생기면(D3~D4) 3면도로 연결합니다 */}
          <button type="button" disabled className={btnOutline}>
            <FileText size={16} aria-hidden="true" />
            도면 보기 (준비 중)
          </button>
          {vessel.source_url && (
            <a href={vessel.source_url} target="_blank" rel="noreferrer" className={btnOutline}>
              <ExternalLink size={16} aria-hidden="true" />
              트윈쉽스 홈페이지
            </a>
          )}
        </div>
      </section>

      <section aria-label="위치와 출처" className="space-y-2 text-sm text-muted">
        <p className="flex items-start gap-2">
          <MapPin size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>
            {scene.address} 앞바다 · 배 위치 {formatLatLng(scene.lat, scene.lng)} (포구에서 바다 쪽으로 띄운 가상 위치, 실제 어장
            좌표 아님)
          </span>
        </p>
        <p>데이터: {scene.data_source}</p>
        <Link href={`/scenes?vessel=${vessel.slug}`} className="inline-block font-semibold text-secondary hover:underline">
          {vessel.name} 장면 모두 보기
        </Link>
        <DataSourceNote fromServer={data.fromServer} error={data.error} />
      </section>
    </article>
  );
}
