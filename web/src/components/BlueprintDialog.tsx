"use client";

// 도면 크게 보기 창. Esc 나 바깥을 누르면 닫힙니다.
import { X } from "lucide-react";
import { useEffect } from "react";
import { BlueprintView } from "@/components/BlueprintView";
import type { Vessel } from "@/lib/types";

export function BlueprintDialog({ vessel, onClose }: { vessel: Vessel; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div role="dialog" aria-modal="true" aria-label={`${vessel.name} 개념 도면`} className="fixed inset-0 z-50 flex items-center justify-center bg-night/90 p-3 md:p-8" onClick={onClose}>
      <div className="relative h-[82vh] w-full max-w-6xl overflow-hidden rounded-card border border-white/10" onClick={(e) => e.stopPropagation()}>
        <BlueprintView vessel={vessel} className="h-full w-full" />
        <button type="button" onClick={onClose} aria-label="도면 닫기" className="absolute right-3 top-3 rounded-pill bg-white/15 p-2 text-white hover:bg-white/25">
          <X size={20} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
