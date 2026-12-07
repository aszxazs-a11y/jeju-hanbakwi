"use client";

// 요트 주문제작(/yacht). 몸통은 components/YachtScreen.tsx (앱 웹뷰용 /embed/yacht 와 함께 씀)
import { Suspense } from "react";
import { Loading } from "@/components/States";
import { YachtScreen } from "@/components/YachtScreen";

// useSearchParams 를 쓰는 화면은 Suspense 로 감싸야 빌드가 통과합니다.
export default function YachtPage() {
  return (
    <Suspense fallback={<Loading />}>
      <YachtScreen />
    </Suspense>
  );
}
