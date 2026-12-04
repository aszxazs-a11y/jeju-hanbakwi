"use client";

// 챗봇을 처음 열 때 보이는 개인정보 수집 · 이용(국외 이전 포함) 동의 창.
// [필수] 체크를 해야 '동의하고 시작'이 눌리고, 동의하지 않으면 챗봇만 닫힙니다(나머지 기능은 그대로).
import Link from "next/link";
import { useId, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { CONSENT_ITEMS, CONSENT_WARNING } from "@/lib/privacy";

type Props = { onAgree: () => void; onDecline: () => void };

export function ConsentGate({ onAgree, onDecline }: Props) {
  const [checked, setChecked] = useState(false);
  const boxId = useId();

  return (
    <div className="flex-1 overflow-y-auto bg-sand p-4 text-sm text-ink">
      <p className="flex items-center gap-1.5 font-bold">
        <ShieldCheck size={16} className="text-secondary" aria-hidden="true" />
        개인정보 수집 · 이용 동의
      </p>
      <p className="mt-1 text-xs leading-relaxed text-muted">
        챗봇은 질문을 AI(Google Gemini)로 보내 답을 만들어요. 쓰기 전에 아래 내용에 동의해 주세요.
      </p>

      <dl className="mt-3 divide-y divide-line rounded-card border border-line bg-surface">
        {CONSENT_ITEMS.map((item) => (
          <div key={item.label} className="grid grid-cols-[5.5rem_1fr] gap-2 px-3 py-2 text-xs leading-relaxed">
            <dt className="font-semibold text-secondary">{item.label}</dt>
            <dd>{item.value}</dd>
          </div>
        ))}
      </dl>

      <p className="mt-2 text-xs font-semibold text-primary-dark">{CONSENT_WARNING}</p>

      <label htmlFor={boxId} className="mt-3 flex cursor-pointer items-start gap-2 rounded-card border border-line bg-surface p-3 text-xs leading-relaxed">
        <input id={boxId} type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} className="mt-0.5 h-4 w-4 accent-secondary" />
        <span>
          <strong>[필수]</strong> 위 개인정보 수집 · 이용과 국외 이전(Google, 미국)에 동의합니다.{" "}
          <Link href="/privacy" className="font-semibold text-secondary underline underline-offset-2">
            처리방침 전문 보기
          </Link>
        </span>
      </label>

      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={onDecline}
          className="flex-1 rounded-pill border border-line bg-surface px-3 py-2 text-xs font-semibold text-muted hover:text-ink"
        >
          동의하지 않음
        </button>
        <button
          type="button"
          disabled={!checked}
          onClick={onAgree}
          className="flex-1 rounded-pill bg-primary px-3 py-2 text-xs font-bold text-ink transition-colors hover:bg-primary-dark disabled:opacity-40"
        >
          동의하고 시작
        </button>
      </div>
    </div>
  );
}
