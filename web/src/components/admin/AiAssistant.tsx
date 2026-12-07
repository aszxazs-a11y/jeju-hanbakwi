"use client";

// 관리자 AI 입력창: 말로 시키면 AI(Gemini, 서버가 부름)가 '바꿀 내용'을 제안하고, 관리자가 보고 적용합니다.
// AI 는 저장하지 못합니다. '적용'을 누르면 사람이 고칠 때와 같은 주소(POST · PATCH)로 저장되고, 서버가 같은 규칙으로 검사합니다.
import { Check, Loader2, Sparkles, X } from "lucide-react";
import { useState } from "react";
import { btnOutline, btnPrimary, card } from "@/components/ui";
import { adminAi, adminCreateNow, adminPatchNow, adminPatchVessel, errorMessage } from "@/lib/api";
import { AI_LABELS, FIELD_NAMES, showValue, type AiAction, type AiProposal } from "@/lib/adminForms";
import { ErrorNote } from "./Field";

const MAX = 4000;
const EXAMPLES = [
  "아래 기사를 읽고 2026 소식 카드 한 장으로 정리해서 추가해 줘. (기사 주소와 본문을 붙여 넣기)",
  "AI R&D 카드 설명을 더 쉬운 말로 다듬어 줘.",
  "2025 카드 중 공식 홈페이지 링크만 있는 카드를 찾아서 제목을 더 짧게 바꿔 줘.",
];

type Status = { state: "ready" | "busy" | "done" | "skipped" | "failed"; error?: string };

export function AiAssistant({ token, onApplied }: { token: string; onApplied: () => void }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [proposal, setProposal] = useState<AiProposal | null>(null);
  const [status, setStatus] = useState<Status[]>([]);

  async function ask(event: React.FormEvent) {
    event.preventDefault();
    if (!text.trim() || busy) return;
    setBusy(true);
    setError(null);
    setProposal(null);
    try {
      const result = await adminAi(token, text.trim());
      setProposal(result);
      setStatus(result.actions.map(() => ({ state: "ready" })));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function apply(index: number) {
    const action = proposal?.actions[index];
    if (!action || status[index]?.state !== "ready") return;
    const mark = (s: Status) => setStatus((all) => all.map((old, i) => (i === index ? s : old)));
    mark({ state: "busy" });
    try {
      await save(token, action);
      mark({ state: "done" });
      onApplied(); // 아래 목록을 새로 받아 바뀐 내용을 보여 줌
    } catch (e) {
      mark({ state: "failed", error: errorMessage(e) });
    }
  }

  async function applyAll() {
    // 차례로 하나씩(같은 카드를 두 번 고치는 제안이 있어도 순서대로 저장되게)
    for (let i = 0; i < (proposal?.actions.length ?? 0); i++) await apply(i);
  }

  const ready = status.filter((s) => s.state === "ready").length;

  return (
    <section aria-label="AI 에게 시키기" className={`${card} p-4 md:p-6`}>
      <h2 className="flex items-center gap-2 text-lg font-bold">
        <Sparkles size={18} className="text-secondary" aria-hidden="true" /> AI 에게 시키기
      </h2>
      <p className="mt-1 text-sm text-muted">
        고칠 내용을 말로 적으면 AI 가 제안을 만들어요. 제안을 보고 <b>적용</b>을 눌러야 저장돼요. 링크 주소는 여기 적은 글이나 지금 자료에 있는 것만 받아요.
      </p>
      <form onSubmit={ask} className="mt-4 grid gap-3">
        <label htmlFor="ai-instruction" className="sr-only">
          AI 에게 시킬 일
        </label>
        <textarea
          id="ai-instruction"
          value={text}
          onChange={(e) => setText(e.target.value.slice(0, MAX))}
          rows={4}
          placeholder="예: 아래 기사를 2026 소식 카드로 정리해서 추가해 줘. https://... (기사 본문)"
          className="w-full rounded-card border border-line bg-surface px-3 py-2 text-sm placeholder:text-muted focus:border-secondary focus:outline-none"
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* 예시는 폰 폭에서 줄을 바꿔 보이게(한 줄로 두면 화면이 옆으로 밀림) */}
          <div className="flex min-w-0 flex-1 flex-wrap gap-2">
            {EXAMPLES.map((example) => (
              <button
                key={example}
                type="button"
                className="rounded-card border border-line bg-surface px-3 py-1.5 text-left text-xs text-ink transition-colors hover:border-secondary"
                onClick={() => setText(example)}
              >
                {example}
              </button>
            ))}
          </div>
          <span className="font-mono text-[11px] text-muted">{text.length} / {MAX}</span>
        </div>
        <button type="submit" className={`${btnPrimary} justify-self-start`} disabled={busy || !text.trim()}>
          {busy ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Sparkles size={16} aria-hidden="true" />}
          {busy ? "AI 가 생각하는 중..." : "제안 받기"}
        </button>
      </form>

      {error && <div className="mt-4"><ErrorNote text={error} /></div>}

      {proposal && (
        <div className="mt-5 grid gap-3 border-t border-line pt-4" aria-live="polite">
          <p className="text-sm">
            <b>AI:</b> {proposal.summary}
          </p>
          {proposal.dropped.length > 0 && (
            <ul className="grid gap-1 text-xs text-muted">
              {proposal.dropped.map((reason) => (
                <li key={reason}>· 규칙에 맞지 않아 뺀 제안: {reason}</li>
              ))}
            </ul>
          )}
          {proposal.actions.map((action, i) => (
            <ActionCard key={i} action={action} status={status[i]} onApply={() => apply(i)} onSkip={() => setStatus((all) => all.map((s, j) => (j === i ? { state: "skipped" } : s)))} />
          ))}
          {ready > 1 && (
            <button type="button" className={`${btnPrimary} justify-self-start`} onClick={applyAll}>
              <Check size={16} aria-hidden="true" /> 남은 제안 {ready}개 모두 적용
            </button>
          )}
        </div>
      )}
    </section>
  );
}

function save(token: string, action: AiAction) {
  if (action.op === "create_now") return adminCreateNow(token, action.data);
  if (action.op === "update_now") return adminPatchNow(token, action.target_id, action.data);
  return adminPatchVessel(token, action.target_id, action.data);
}

function ActionCard({ action, status, onApply, onSkip }: { action: AiAction; status?: Status; onApply: () => void; onSkip: () => void }) {
  const target = action.op === "create_now" ? "새 카드" : action.op === "update_now" ? `카드 #${action.target_id}` : `배 #${action.target_id}`;
  const rows = Object.entries(action.data).filter(([key, value]) => !(action.op === "create_now" && key === "hidden" && value === false));
  const state = status?.state ?? "ready";
  return (
    <article className={`rounded-card border p-3 ${state === "done" ? "border-secondary bg-secondary/5" : "border-line"} ${state === "skipped" ? "opacity-50" : ""}`}>
      <p className="text-sm font-bold">
        {AI_LABELS[action.op]} <span className="font-mono text-xs font-normal text-muted">{target}</span>
      </p>
      <dl className="mt-2 grid gap-1.5 text-sm">
        {rows.map(([key, value]) => (
          <div key={key} className="grid gap-0.5 sm:grid-cols-[7rem_1fr]">
            <dt className="text-xs font-semibold text-muted">{FIELD_NAMES[key] ?? key}</dt>
            <dd className="break-all">
              {action.before && key in action.before && (
                <span className="text-muted line-through">{showValue(action.before[key])}</span>
              )}
              {action.before && key in action.before && <span aria-hidden="true"> → </span>}
              <span className="font-medium">{showValue(value)}</span>
            </dd>
          </div>
        ))}
      </dl>
      {status?.error && <div className="mt-2"><ErrorNote text={status.error} /></div>}
      <div className="mt-3 flex flex-wrap gap-2">
        {state === "ready" && (
          <>
            <button type="button" className={btnPrimary} onClick={onApply}>
              <Check size={15} aria-hidden="true" /> 적용
            </button>
            <button type="button" className={btnOutline} onClick={onSkip}>
              <X size={15} aria-hidden="true" /> 빼기
            </button>
          </>
        )}
        {state === "busy" && <span className="text-sm text-muted">저장하는 중...</span>}
        {state === "done" && <span className="text-sm font-semibold text-secondary">✓ 적용했어요</span>}
        {state === "skipped" && <span className="text-sm text-muted">뺐어요</span>}
      </div>
    </article>
  );
}
