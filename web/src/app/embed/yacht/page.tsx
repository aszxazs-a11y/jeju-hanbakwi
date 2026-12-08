"use client";

// 이 파일이 하는 일: 전기 레저관광선 구성안 화면만 화면 가득 보여 주는 주소(/embed/yacht).
// 앱(Flutter)의 전기 관광선 탭이 웹뷰로 이 주소를 띄웁니다. 3D · 배치도를 앱에서 다시 만들지 않고 웹에서 한 번만 만들어 함께 씁니다.
// (같은 방식: /embed/ship — 배 한 척 쇼룸)
import { Suspense } from "react";
import { Loading } from "@/components/States";
import { YachtScreen } from "@/components/YachtScreen";

export default function EmbedYachtPage() {
  // fixed inset-0: 위쪽 메뉴 · 아래 학습용 띠를 덮습니다(앱에는 앱의 메뉴가 따로 있고, 학습용 표시는 화면 안 안내 문구에 있음).
  // --sticky-top: 0 — 앱 웹뷰에는 위쪽 메뉴가 없어, 3D 가 화면 맨 위에 붙게 합니다(YachtScreen).
  // 안쪽 틀은 웹의 본문(layout.tsx 의 main)과 같은 폭 · 여백이라 화면이 /yacht 와 똑같이 놓입니다.
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto overflow-x-clip bg-sand text-ink [--sticky-top:0px]">
      <div className="mx-auto w-full max-w-6xl px-4 pb-6 pt-6">
        <Suspense fallback={<Loading />}>
          <YachtScreen />
        </Suspense>
      </div>
    </div>
  );
}
