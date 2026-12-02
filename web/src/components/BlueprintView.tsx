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

// 선도 시트(2번 시트). 선형 계산이 three 를 함께 불러오므로 같은 방식으로 나눠 불러옵니다.
export const LinesPlanView = dynamic(() => import("./LinesPlan"), {
  ssr: false,
  loading: () => (
    <div role="status" className="flex h-full items-center justify-center bg-blueprint text-xs text-blueprint-line/80">
      선도를 그리는 중이에요...
    </div>
  ),
});
