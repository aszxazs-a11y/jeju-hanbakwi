"use client";

// 관리자 · 배 탭: 쇼룸 배 정보 고치기, 숨기기/다시 보이기.
// 배 추가 · 삭제는 없습니다 — 새 배는 3D 모형과 도면 7장을 그리는 코드가 함께 있어야 해서 개발자의 일입니다.
import { Eye, EyeOff, Pencil } from "lucide-react";
import { useCallback, useState } from "react";
import { btnOutline, btnPrimary, card } from "@/components/ui";
import { useCursorList } from "@/hooks/useCursorList";
import { adminListVessels, adminPatchVessel, errorMessage, type AdminFilter } from "@/lib/api";
import {
  BEAM_RANGE, LENGTH_RANGE, LIMITS, validateVessel, vesselChanges, vesselDraft,
  type FieldErrors, type VesselDraft,
} from "@/lib/adminForms";
import type { AdminVessel } from "@/lib/types";
import { AdminListFrame } from "./AdminListFrame";
import { ErrorNote, Field, HiddenBadge } from "./Field";

export function VesselAdmin({ token, version }: { token: string; version: number }) {
  const [filter, setFilter] = useState<AdminFilter>({ q: "", hidden: null });
  const fetchPage = useCallback(
    (cursor: number | null) => adminListVessels(token, filter, cursor),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- version 은 값이 아니라 "다시 받기" 신호
    [token, filter, version],
  );
  const list = useCursorList<AdminVessel>(fetchPage);
  return (
    <div className="grid gap-4">
      <p className="text-sm text-muted">
        배를 새로 더하거나 지울 수는 없어요. 새 배는 3D 모형과 도면을 함께 만들어야 해서 개발자에게 맡겨 주세요. 숨긴 배는 쇼룸 · 챗봇에서 빠져요.
      </p>
      <AdminListFrame<AdminVessel> what="배" filter={filter} onFilter={setFilter} list={list} placeholder="배 이름 · 하는 일 · 필요한 까닭으로 찾기">
        {(vessel) => <VesselRow vessel={vessel} token={token} onSaved={list.update} />}
      </AdminListFrame>
    </div>
  );
}

function VesselRow({ vessel, token, onSaved }: { vessel: AdminVessel; token: string; onSaved: (v: AdminVessel) => void }) {
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggleHidden() {
    setBusy(true);
    setError(null);
    try {
      onSaved(await adminPatchVessel(token, vessel.id, { hidden: !vessel.hidden }));
    } catch (e) {
      setError(errorMessage(e)); // 예: 마지막 한 척은 숨길 수 없음
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className={`${card} p-4 md:p-5 ${vessel.hidden ? "opacity-70" : ""}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 basis-60">
          <p className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-mono text-muted">#{vessel.id} · {vessel.slug}</span>
            {vessel.hidden && <HiddenBadge />}
          </p>
          <h3 className="mt-2 text-base font-bold">{vessel.name}</h3>
          <p className="mt-1 text-sm leading-relaxed text-ink/75">{vessel.role}</p>
          <p className="mt-2 text-xs text-muted">
            가정 치수 {vessel.assumed_length_m ?? "-"} m × {vessel.assumed_beam_m ?? "-"} m
          </p>
        </div>
        {!editing && (
          <div className="flex shrink-0 flex-wrap gap-2">
            <button type="button" className={btnOutline} onClick={() => setEditing(true)}>
              <Pencil size={15} aria-hidden="true" /> 고치기
            </button>
            <button type="button" className={btnOutline} onClick={toggleHidden} disabled={busy}>
              {vessel.hidden ? <Eye size={15} aria-hidden="true" /> : <EyeOff size={15} aria-hidden="true" />}
              {vessel.hidden ? "다시 보이기" : "숨기기"}
            </button>
          </div>
        )}
      </div>
      {error && <div className="mt-3"><ErrorNote text={error} /></div>}
      {editing && (
        <VesselForm
          vessel={vessel}
          onCancel={() => setEditing(false)}
          onSave={async (draft) => {
            const changes = vesselChanges(vessel, draft);
            if (Object.keys(changes).length > 0) onSaved(await adminPatchVessel(token, vessel.id, changes));
            setEditing(false);
          }}
        />
      )}
    </article>
  );
}

function VesselForm({ vessel, onCancel, onSave }: { vessel: AdminVessel; onCancel: () => void; onSave: (d: VesselDraft) => Promise<void> }) {
  const [draft, setDraft] = useState<VesselDraft>(() => vesselDraft(vessel));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (key: keyof VesselDraft) => (value: string) => setDraft((d) => ({ ...d, [key]: value }));

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const found = validateVessel(draft);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    setBusy(true);
    setServerError(null);
    try {
      await onSave(draft);
    } catch (e) {
      setServerError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="mt-4 grid gap-3 border-t border-line pt-4">
      <Field label="배 이름" value={draft.name} onChange={set("name")} error={errors.name} max={LIMITS.name} />
      <Field label="하는 일" value={draft.role} onChange={set("role")} error={errors.role} max={LIMITS.role} multiline />
      <Field label="필요한 까닭 (숫자는 출처와 함께)" value={draft.why} onChange={set("why")} error={errors.why} max={LIMITS.why} multiline />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={`가정 길이 m (${LENGTH_RANGE.join("~")})`} value={draft.length} onChange={set("length")} error={errors.length} inputMode="decimal" />
        <Field label={`가정 폭 m (${BEAM_RANGE.join("~")})`} value={draft.beam} onChange={set("beam")} error={errors.beam} inputMode="decimal" />
      </div>
      <p className="text-xs text-muted">치수를 바꿔도 3D 모형 크기는 그대로예요. 도면 · 챗봇에 적히는 가정값이 바뀌어요.</p>
      <Field label="그림 출처" value={draft.imageCredit} onChange={set("imageCredit")} error={errors.imageCredit} max={LIMITS.credit} />
      <Field label="자료 주소 (https://)" value={draft.sourceUrl} onChange={set("sourceUrl")} error={errors.sourceUrl} inputMode="url" />
      {serverError && <ErrorNote text={serverError} />}
      <div className="flex flex-wrap gap-2">
        <button type="submit" className={btnPrimary} disabled={busy}>
          {busy ? "저장하는 중..." : "저장하기"}
        </button>
        <button type="button" className={btnOutline} onClick={onCancel} disabled={busy}>
          그만두기
        </button>
      </div>
    </form>
  );
}
