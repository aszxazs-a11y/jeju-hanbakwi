"use client";

// 이 파일이 하는 일: 배 한 척의 3D 쇼룸 + 설명 패널만 화면 가득 보여 주는 주소(/embed/ship?slug=…).
// 앱(Flutter)의 배 상세 화면이 웹뷰로 이 주소를 띄웁니다. 3D · 도면을 앱에서 다시 만들지 않고 웹에서 한 번만 만들어 함께 씁니다.
// (같은 방식: /embed/map3d — 3D 지도)
import { Suspense, useCallback, useState } from "react";
import { useSearchParams } from "next/navigation";
import { BlueprintDialog } from "@/components/BlueprintDialog";
import type { ShowroomMode } from "@/components/Showroom";
import { ShowroomPanel } from "@/components/ShowroomPanel";
import { ShowroomView } from "@/components/ShowroomView";
import { Loading } from "@/components/States";
import { btnGhostDark } from "@/components/ui";
import { useVessels } from "@/hooks/useVessels";
import { findVessel } from "@/lib/showroom";

export default function EmbedShipPage() {
  return (
    <Suspense fallback={<Loading />}>
      <EmbedShip />
    </Suspense>
  );
}

function EmbedShip() {
  const slug = useSearchParams().get("slug");
  // 서버(GET /vessels)에 닿지 못하면 임시 데이터로 먼저 보여 줍니다(홈 쇼룸과 같음)
  const { vessels } = useVessels();
  const vessel = findVessel(vessels, slug);
  const [mode, setMode] = useState<ShowroomMode>("outside");
  const [blueprintOpen, setBlueprintOpen] = useState(false);
  const openInside = useCallback(() => setMode("inside"), []);
  const closeBlueprint = useCallback(() => setBlueprintOpen(false), []);

  // fixed inset-0: 위쪽 메뉴 · 아래 학습용 띠를 덮고 화면 전체를 씁니다(앱에는 앱의 메뉴가 따로 있고, 학습용 표시는 패널 안에 있음)
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-night text-mist">
      {!vessel ? (
        <p className="p-6 text-sm text-mist/80">보여 줄 배가 없어요.</p>
      ) : (
        <>
          <div className="relative h-[58vh] min-h-[320px]">
            <ShowroomView vessel={vessel} mode={mode} onShipClick={openInside} className="h-full w-full" />
            {mode === "inside" && (
              <div className="absolute inset-x-0 bottom-4 px-4">
                <button type="button" onClick={() => setMode("outside")} className={`${btnGhostDark} bg-night/60 backdrop-blur`}>
                  ← 외관으로 돌아가기
                </button>
              </div>
            )}
          </div>
          <div className="px-4 pb-8 pt-4">
            <ShowroomPanel vessel={vessel} mode={mode} onModeChange={setMode} onOpenBlueprint={() => setBlueprintOpen(true)} />
          </div>
          {blueprintOpen && <BlueprintDialog vessel={vessel} onClose={closeBlueprint} />}
        </>
      )}
    </div>
  );
}
