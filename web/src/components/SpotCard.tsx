import type { Spot } from "@/lib/types";
import SpotImage from "./SpotImage";

type Props = {
  spot: Spot;
  className?: string;
};

// 관광지 카드 한 장. 상세 화면은 D2 에 만들므로 오늘은 누르지 않는 카드입니다.
export default function SpotCard({ spot, className = "" }: Props) {
  return (
    <article className={`overflow-hidden rounded-card border border-line bg-surface ${className}`}>
      <SpotImage imageUrl={spot.image_url} title={spot.title} tags={spot.theme_tags} className="aspect-4/3 w-full" />
      <div className="space-y-1.5 p-4">
        <div className="flex items-center gap-2 text-xs text-muted">
          <span>{spot.category}</span>
          <span aria-hidden>·</span>
          <span>{spot.area}</span>
          <span className="ml-auto rounded-pill bg-teal-50 px-2.5 py-0.5 font-semibold text-secondary">
            {spot.indoor ? "실내" : "실외"}
          </span>
        </div>
        <h3 className="font-bold text-ink">{spot.title}</h3>
        <p className="line-clamp-2 text-sm text-muted">{spot.one_liner}</p>
        {/* 공개 라이선스 사진은 저작자·라이선스를 함께 적어야 써도 됩니다 */}
        {spot.image_url && spot.image_credit && (
          <p className="truncate pt-1 text-[11px] text-muted">
            사진:{" "}
            <a
              href={spot.image_source_url ?? undefined}
              target="_blank"
              rel="noopener noreferrer"
              className="underline-offset-2 hover:underline"
            >
              {spot.image_credit}
            </a>
          </p>
        )}
      </div>
    </article>
  );
}
