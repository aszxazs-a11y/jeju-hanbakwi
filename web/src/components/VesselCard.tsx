// 특수선 카드 한 장. 홈에서 4장을 보여 주고, 누르면 그 배의 장면 목록으로 갑니다.
import Link from "next/link";
import type { Vessel } from "@/lib/types";
import { SpotImage } from "./SpotImage";

type Props = { vessel: Vessel; sceneCount: number; className?: string };

export function VesselCard({ vessel, sceneCount, className = "" }: Props) {
  return (
    <article className={`overflow-hidden rounded-card border border-line bg-surface ${className}`}>
      <Link href={`/scenes?vessel=${vessel.slug}`} className="block">
        {/* 배 그림은 직접 그린 SVG. 불러오지 못하면 바다색 대체 그림 */}
        <SpotImage imageUrl={vessel.image_url} title={vessel.name} tags={["바다"]} className="aspect-5/3 w-full" />
        <div className="space-y-1.5 p-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-bold">{vessel.name}</h3>
            <span className="shrink-0 rounded-pill bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-secondary">
              장면 {sceneCount}곳
            </span>
          </div>
          <p className="line-clamp-2 text-sm text-muted">{vessel.role}</p>
        </div>
      </Link>
    </article>
  );
}
