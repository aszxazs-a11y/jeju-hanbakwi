"use client";

// 도면 세트 창. 미리보기 도면을 누르면 시트들이 차례로 펼쳐지며 아래로 쌓입니다(1 일반배치도 · 2 선도 …).
// 시트는 도면 용지처럼 16:10 비율(화면 높이와 상관없이 같은 모양). 실제 도면 세트를 책상에 펼쳐 넘겨 보듯 스크롤로 훑고, 위 띠의 시트 번호를 누르면 그 시트로 바로 갑니다.
// Esc · 닫기 버튼 · 시트 바깥 빈 곳을 누르면 닫힙니다.
import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { SHEET_VIEWS } from "@/components/BlueprintView";
import { DRAWING_SHEETS, type SheetId } from "@/lib/blueprint";
import type { Vessel } from "@/lib/types";

export function BlueprintDialog({ vessel, onClose }: { vessel: Vessel; onClose: () => void }) {
  const [active, setActive] = useState<SheetId>("ga");
  const scroller = useRef<HTMLDivElement>(null);
  const sheets = useRef<Partial<Record<SheetId, HTMLElement | null>>>({});

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // 지금 화면 가운데에 있는 시트를 위 띠에 표시
  useEffect(() => {
    const root = scroller.current;
    if (!root) return;
    const watch = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive((e.target as HTMLElement).dataset.sheet as SheetId);
      },
      { root, rootMargin: "-45% 0px -45% 0px" },
    );
    for (const el of Object.values(sheets.current)) if (el) watch.observe(el);
    return () => watch.disconnect();
  }, []);

  const jump = (id: SheetId) => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    sheets.current[id]?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  };
  // 시트가 아닌 빈 곳(배경 · 여백)을 누르면 닫기
  const closeOnBackdrop = (e: React.MouseEvent) => e.target === e.currentTarget && onClose();

  return (
    <div role="dialog" aria-modal="true" aria-label={`${vessel.name} 개념 도면 세트`} className="fixed inset-0 z-50 flex flex-col bg-night/95">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-white/10 px-3 py-2 md:px-6">
        <div className="mr-auto min-w-0">
          <p className="truncate text-sm font-bold text-white">{vessel.name} · 개념 도면 세트</p>
          <p className="text-[11px] text-white/55">
            {DRAWING_SHEETS.length}장 · 학습용 개념 도면 · 실제 설계 아님
          </p>
        </div>
        <nav aria-label="도면 시트" className="flex gap-1">
          {DRAWING_SHEETS.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => jump(s.id)}
              aria-current={active === s.id ? "true" : undefined}
              className={`rounded-pill px-3 py-1 text-xs font-semibold transition ${
                active === s.id ? "bg-blueprint-line text-blueprint" : "text-white/75 hover:bg-white/10"
              }`}
            >
              {i + 1} {s.ko} <span className="opacity-60">{s.code}</span>
            </button>
          ))}
        </nav>
        <button type="button" onClick={onClose} aria-label="도면 닫기" className="rounded-pill bg-white/15 p-1.5 text-white hover:bg-white/25">
          <X size={18} aria-hidden="true" />
        </button>
      </header>

      <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto" onClick={closeOnBackdrop}>
        <div className="mx-auto flex max-w-6xl flex-col gap-8 px-3 py-5 md:px-6" onClick={closeOnBackdrop}>
          {DRAWING_SHEETS.map((s, i) => (
            <section
              key={s.id}
              data-sheet={s.id}
              ref={(el) => {
                sheets.current[s.id] = el;
              }}
              aria-label={`시트 ${i + 1} ${s.ko}`}
              className="sheet-unfold scroll-mt-4"
              style={{ animationDelay: `${i * 140}ms` }}
            >
              <p className="mb-2 font-mono text-[11px] tracking-[0.08em] text-white/60">
                SHEET {i + 1} OF {DRAWING_SHEETS.length} · {s.ko} {s.en}
              </p>
              <div className="aspect-[16/10] min-h-[660px] overflow-hidden rounded-card border border-white/10 shadow-2xl">
                <LazySheet>{(() => {
                  const View = SHEET_VIEWS[s.id];
                  return <View vessel={vessel} className="h-full w-full" />;
                })()}</LazySheet>
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * 화면 가까이(한 화면 정도 앞) 오면 그때 시트를 그리고, 한 번 그린 뒤에는 그대로 둡니다.
 * 시트가 7장이라 한꺼번에 그리면 처음 열 때 느려지기 때문입니다.
 */
function LazySheet({ children }: { children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = box.current;
    if (!el || shown) return;
    const watch = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && setShown(true), { rootMargin: "100% 0px" });
    watch.observe(el);
    return () => watch.disconnect();
  }, [shown]);
  return (
    <div ref={box} className="h-full w-full">
      {shown ? children : <div className="h-full w-full bg-blueprint" />}
    </div>
  );
}
