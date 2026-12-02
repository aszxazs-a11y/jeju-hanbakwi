"use client";

// 3D 쇼룸을 "브라우저에서만" 불러오는 얇은 껍데기. (Three.js 는 서버에서 실행할 수 없고, 용량도 커서 필요할 때만 받습니다)
import dynamic from "next/dynamic";

export const ShowroomView = dynamic(() => import("./Showroom"), {
  ssr: false,
  loading: () => (
    <div role="status" className="flex h-full items-center justify-center bg-night text-sm text-mist/80">
      3D 바다 쇼룸을 불러오는 중이에요...
    </div>
  ),
});
