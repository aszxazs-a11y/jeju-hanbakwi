// 장면 카드 한 장. 홈 · 장면 목록에서 같이 씁니다.
import Link from "next/link";
import type { Scene, Vessel } from "@/lib/types";
import { SpotImage } from "./SpotImage";

type Props = { scene: Scene; vessel?: Vessel; className?: string };

export function SceneCard({ scene, vessel, className = "" }: Props) {
  return (
    <article className={`overflow-hidden rounded-card border border-line bg-surface transition-colors hover:border-secondary ${className}`}>
      <Link href={`/scenes/${scene.id}`} className="block">
        <SpotImage imageUrl={scene.image_url} title={scene.title} tags={["바다"]} className="aspect-5/3 w-full" />
        <div className="space-y-1.5 p-4">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
            <span>{scene.port_name}</span>
            <span aria-hidden="true">·</span>
            <span>{scene.area}</span>
            {vessel && (
              <span className="ml-auto whitespace-nowrap rounded-pill border border-secondary/40 px-2.5 py-0.5 font-semibold text-secondary">
                {vessel.name}
              </span>
            )}
          </div>
          <h3 className="font-bold tracking-[-0.02em]">{scene.title}</h3>
          <p className="line-clamp-2 text-sm text-muted">{scene.one_liner}</p>
        </div>
      </Link>
    </article>
  );
}
