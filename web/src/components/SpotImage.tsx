"use client";

// 관광지 사진. 주소가 없거나(null) 불러오기에 실패하면 테마 색의 "대체 그림"을 보여 줘서 화면이 비지 않게 합니다.
import { useState } from "react";
import { Mountain, Sun, Waves, type LucideIcon } from "lucide-react";
import { pickFallbackTone, type FallbackTone } from "@/lib/format";

const TONES: Record<FallbackTone, { bg: string; Icon: LucideIcon }> = {
  sea: { bg: "bg-linear-to-br from-teal-100 to-cyan-300 text-teal-700", Icon: Waves },
  green: { bg: "bg-linear-to-br from-lime-100 to-emerald-300 text-emerald-800", Icon: Mountain },
  sand: { bg: "bg-linear-to-br from-orange-100 to-amber-200 text-orange-700", Icon: Sun },
};

type Props = {
  imageUrl: string | null;
  title: string;
  tags: string[];
  className?: string; // 크기·비율은 부르는 쪽에서 정합니다
};

export default function SpotImage({ imageUrl, title, tags, className = "" }: Props) {
  // "어떤 주소가 실패했는지"를 기억해 두면, 주소가 바뀔 때 따로 초기화하지 않아도 됩니다.
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  if (imageUrl && failedUrl !== imageUrl) {
    return (
      // 사진 크기가 제각각이라 next/image 대신 일반 img 를 씁니다(비율은 className 으로 고정).
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={imageUrl}
        alt={title}
        loading="lazy"
        onError={() => setFailedUrl(imageUrl)}
        className={`object-cover ${className}`}
      />
    );
  }

  const { bg, Icon } = TONES[pickFallbackTone(tags)];
  return (
    <div role="img" aria-label={`${title} (사진 없음)`} className={`flex items-center justify-center ${bg} ${className}`}>
      <Icon size={36} aria-hidden />
    </div>
  );
}
