"use client";

// 도면 시트를 "브라우저에서만" 불러오는 얇은 껍데기 (Three.js 는 서버에서 실행할 수 없음)
// 시트마다 따로 나눠 불러와, 펼친 시트만 내려받습니다.
import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import type { SheetId } from "@/lib/blueprint";
import type { Vessel } from "@/lib/types";

const loading = (text: string) =>
  function Loading() {
    return (
      <div role="status" className="flex h-full items-center justify-center bg-blueprint text-xs text-blueprint-line/80">
        {text}
      </div>
    );
  };

export const BlueprintView = dynamic(() => import("./Blueprint"), { ssr: false, loading: loading("도면을 그리는 중이에요...") });

type SheetProps = { vessel: Vessel; className?: string };

/** 도면 세트의 시트별 화면. lib/blueprint.ts 의 DRAWING_SHEETS 와 같은 id */
export const SHEET_VIEWS: Record<SheetId, ComponentType<SheetProps>> = {
  ga: BlueprintView,
  decks: dynamic(() => import("./DeckPlans"), { ssr: false, loading: loading("갑판별 평면도를 그리는 중이에요...") }),
  lines: dynamic(() => import("./LinesPlan"), { ssr: false, loading: loading("선도를 그리는 중이에요...") }),
  hydro: dynamic(() => import("./HydroSheet"), { ssr: false, loading: loading("정수력 곡선을 계산하는 중이에요...") }),
  tanks: dynamic(() => import("./TankPlan"), { ssr: false, loading: loading("탱크 · 구획 배치도를 그리는 중이에요...") }),
  safety: dynamic(() => import("./SafetyPlan"), { ssr: false, loading: loading("안전 배치도를 그리는 중이에요...") }),
  sld: dynamic(() => import("./SingleLine"), { ssr: false, loading: loading("계통도를 그리는 중이에요...") }),
};
