"use client";

// 고른 요트의 사양 요약 표 + "사양 복사". 이 사이트는 연락처를 받지 않으므로,
// 고른 내용을 글로 복사해 트윈쉽스 공식 문의에 붙여 넣을 수 있게 합니다(계산은 lib/yachtSpec.ts).
import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { btnOutline, card } from "@/components/ui";
import { choiceQuery, type YachtChoice } from "@/lib/yacht";
import { specRows, specText, WIDE_ROWS } from "@/lib/yachtSpec";

type CopyState = "idle" | "done" | "failed";

export function YachtSpec({ choice }: { choice: YachtChoice }) {
  const [state, setState] = useState<CopyState>("idle");
  const rows = specRows(choice);

  async function copy() {
    // 앱 웹뷰(/embed/yacht)에서 복사해도 받는 사람이 열 수 있는 주소(/yacht)를 적습니다
    const text = specText(choice, `${window.location.origin}/yacht${choiceQuery(choice)}`);
    try {
      await navigator.clipboard.writeText(text);
      setState("done");
    } catch {
      // 웹뷰 · 오래된 브라우저는 복사가 막혀 있을 수 있음 → 글을 펼쳐 보여 주고 직접 복사하게
      setState("failed");
    }
  }

  return (
    <div className={`${card} p-5 md:p-6`}>
      <dl className="grid gap-x-8 sm:grid-cols-2">
        {rows.map(([k, v]) => (
          <div key={k} className={`flex gap-3 border-b border-line py-2.5 text-sm ${WIDE_ROWS.has(k) ? "sm:col-span-2" : ""}`}>
            <dt className="w-24 shrink-0 font-mono text-[11px] tracking-[0.08em] text-muted">{k}</dt>
            <dd className="font-semibold text-ink">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button type="button" onClick={copy} className={btnOutline}>
          {state === "done" ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
          사양 복사
        </button>
        <p role="status" className="text-xs text-muted">
          {state === "done" && "복사했어요. 트윈쉽스 문의 글에 붙여 넣어 보세요."}
          {state === "failed" && "자동으로 복사하지 못했어요. 아래 글을 직접 복사해 주세요."}
          {state === "idle" && "가격 · 납기는 다루지 않아요. 고른 항목의 이름만 담겨요."}
        </p>
      </div>
      {state === "failed" && (
        <textarea
          readOnly
          aria-label="고른 사양 글"
          rows={rows.length + 2}
          value={specText(choice)}
          onFocus={(e) => e.currentTarget.select()}
          className="mt-3 w-full rounded-card border border-line bg-sand p-3 font-mono text-xs text-ink"
        />
      )}
    </div>
  );
}
