"use client";

// 전기 레저관광선 구성안 3D 화면을 "브라우저에서만" 불러오는 얇은 껍데기(ShowroomView 와 같은 까닭: Three.js 는 서버에서 못 돌고 용량이 큼)
import dynamic from "next/dynamic";

export const YachtStudioView = dynamic(() => import("./YachtStudio"), {
  ssr: false,
  loading: () => (
    <div role="status" className="flex h-full items-center justify-center bg-night text-sm text-mist/80">
      관광선 3D 화면을 불러오는 중이에요...
    </div>
  ),
});
