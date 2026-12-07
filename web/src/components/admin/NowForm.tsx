"use client";

// 소식 카드 입력 폼(추가 · 고치기 같이 씀). 보내기 전에 lib/adminForms.ts 의 규칙으로 먼저 검사해 칸마다 안내합니다.
import { useState } from "react";
import { btnOutline, btnPrimary } from "@/components/ui";
import { errorMessage } from "@/lib/api";
import { LIMITS, nowChanges, nowDraft, nowPayload, validateNow, type FieldErrors, type NowChanges, type NowDraft } from "@/lib/adminForms";
import type { NowEntry, NowLink } from "@/lib/twinships";
import { ErrorNote, Field } from "./Field";

type Result = { payload: ReturnType<typeof nowPayload>; changes: NowChanges };
type Props = { item?: NowEntry; submitLabel: string; onCancel: () => void; onSubmit: (result: Result) => Promise<void> };

const KINDS: { value: NowLink["kind"]; label: string }[] = [
  { value: "news", label: "기사 (트윈쉽스가 직접 나오는 기사)" },
  { value: "official", label: "공식 홈페이지" },
  { value: "video", label: "공식 유튜브" },
];

export function NowForm({ item, submitLabel, onCancel, onSubmit }: Props) {
  const [draft, setDraft] = useState<NowDraft>(() => nowDraft(item));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (key: keyof NowDraft) => (value: string) => setDraft((d) => ({ ...d, [key]: value }));

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const found = validateNow(draft);
    setErrors(found);
    if (Object.keys(found).length > 0) return; // 틀린 칸이 있으면 보내지 않음
    setBusy(true);
    setServerError(null);
    try {
      await onSubmit({ payload: nowPayload(draft), changes: item ? nowChanges(item, draft) : {} });
    } catch (e) {
      setServerError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="mt-4 grid gap-3 border-t border-line pt-4">
      <div className="grid gap-3 sm:grid-cols-[8rem_1fr]">
        <Field label="연도" value={draft.year} onChange={set("year")} error={errors.year} inputMode="numeric" placeholder="2026" />
        <Field label="꼬리표 (영어 대문자)" value={draft.tag} onChange={set("tag")} error={errors.tag} max={LIMITS.tag} placeholder="JEJU" />
      </div>
      <Field label="제목" value={draft.title} onChange={set("title")} error={errors.title} max={LIMITS.title} />
      <Field label="설명 (해요체 한두 문장)" value={draft.body} onChange={set("body")} error={errors.body} max={LIMITS.body} multiline />
      <fieldset className="grid gap-3 rounded-card border border-line p-3">
        <legend className="px-1 text-xs font-semibold">카드를 누르면 여는 링크</legend>
        <label className="grid gap-1 text-xs font-semibold">
          종류
          <select
            value={draft.linkKind}
            onChange={(e) => setDraft((d) => ({ ...d, linkKind: e.target.value as NowLink["kind"] }))}
            className="rounded-card border border-line bg-surface px-3 py-2 text-sm font-normal"
          >
            {KINDS.map((k) => (
              <option key={k.value} value={k.value}>
                {k.label}
              </option>
            ))}
          </select>
        </label>
        <Field label="주소" value={draft.linkHref} onChange={set("linkHref")} error={errors.linkHref} inputMode="url" />
        <Field
          label="이름표 (매체 · 요지 (날짜))"
          value={draft.linkLabel}
          onChange={set("linkLabel")}
          error={errors.linkLabel}
          max={LIMITS.label}
          placeholder="에너지데일리 · 해녀선 전기선박 인터뷰 (2024-05-03)"
        />
      </fieldset>
      <fieldset className="grid gap-3 rounded-card border border-line p-3">
        <legend className="px-1 text-xs font-semibold">공식 영상 단추 (없으면 비워 두기)</legend>
        <Field label="영상 주소" value={draft.videoHref} onChange={set("videoHref")} error={errors.videoHref} inputMode="url" placeholder="https://www.youtube.com/watch?v=..." />
        <Field label="영상 이름표" value={draft.videoLabel} onChange={set("videoLabel")} error={errors.videoLabel} max={LIMITS.label} />
      </fieldset>
      {serverError && <ErrorNote text={serverError} />}
      <div className="flex flex-wrap gap-2">
        <button type="submit" className={btnPrimary} disabled={busy}>
          {busy ? "저장하는 중..." : submitLabel}
        </button>
        <button type="button" className={btnOutline} onClick={onCancel} disabled={busy}>
          그만두기
        </button>
      </div>
    </form>
  );
}
