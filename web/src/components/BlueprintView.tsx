"use client";

// 도면을 "브라우저에서만" 불러오는 얇은 껍데기 (Three.js 는 서버에서 실행할 수 없음)
import dynamic from "next/dynamic";

export const BlueprintView = dynamic(() => import("./Blueprint"), {
  ssr: false,
  loading: () => (
    <div role="status" className="flex h-full items-center justify-center bg-blueprint text-xs text-blueprint-line/80">
      도면을 그리는 중이에요...
    </div>
  ),
});
