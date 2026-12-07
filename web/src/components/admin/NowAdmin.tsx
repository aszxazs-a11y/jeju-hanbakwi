"use client";

// 관리자 · 소식 카드 탭: 검색 · 더 보기 목록, 추가, 고치기, 숨기기/다시 보이기.
// 지우기는 없습니다(숨김으로 대신 — 되돌릴 수 있게). 저장은 서버가 한 번 더 검사합니다.
import { Eye, EyeOff, Pencil, Plus } from "lucide-react";
import { useCallback, useState } from "react";
import { btnOutline, btnPrimary, card } from "@/components/ui";
import { useCursorList } from "@/hooks/useCursorList";
import { adminCreateNow, adminListNow, adminPatchNow, errorMessage, type AdminFilter } from "@/lib/api";
import { type AdminNowItem } from "@/lib/adminForms";
import { AdminListFrame } from "./AdminListFrame";
import { ErrorNote, HiddenBadge } from "./Field";
import { NowForm } from "./NowForm";

type Props = { token: string; version: number };

export function NowAdmin({ token, version }: Props) {
  const [filter, setFilter] = useState<AdminFilter>({ q: "", hidden: null });
  // 조건(검색어 · 숨김) · 암호 · version(AI 적용 뒤 새로 받기)이 바뀌면 처음부터 다시 받습니다
  const fetchPage = useCallback(
    (cursor: number | null) => adminListNow(token, filter, cursor),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- version 은 값이 아니라 "다시 받기" 신호
    [token, filter, version],
  );
  const list = useCursorList<AdminNowItem>(fetchPage);
  const [adding, setAdding] = useState(false);

  return (
    <div className="grid gap-4">
      {adding && (
        <div className={`${card} p-4 md:p-5`}>
          <h3 className="text-base font-bold">새 소식 카드</h3>
          <p className="mt-1 text-xs text-muted">홈 &quot;트윈쉽스는 지금&quot; 에 연도별로 보여요. 링크는 트윈쉽스가 직접 나오는 기사나 공식 자료만 넣어 주세요.</p>
          <NowForm
            submitLabel="추가하기"
            onCancel={() => setAdding(false)}
            onSubmit={async (draft) => {
              const saved = await adminCreateNow(token, draft.payload);
              list.add(saved);
              setAdding(false);
            }}
          />
        </div>
      )}
      <AdminListFrame<AdminNowItem>
        what="소식 카드"
        filter={filter}
        onFilter={setFilter}
        list={list}
        placeholder="꼬리표 · 제목 · 설명으로 찾기"
        toolbar={
          !adding && (
            <button type="button" className={btnPrimary} onClick={() => setAdding(true)}>
              <Plus size={16} aria-hidden="true" /> 카드 추가
            </button>
          )
        }
      >
        {(item) => <NowRow item={item} token={token} onSaved={list.update} />}
      </AdminListFrame>
    </div>
  );
}

/** 카드 한 줄: 보기 ↔ 고치기 */
function NowRow({ item, token, onSaved }: { item: AdminNowItem; token: string; onSaved: (item: AdminNowItem) => void }) {
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggleHidden() {
    setBusy(true);
    setError(null);
    try {
      onSaved(await adminPatchNow(token, item.id, { hidden: !item.hidden }));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className={`${card} p-4 md:p-5 ${item.hidden ? "opacity-70" : ""}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 basis-60">
          <p className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-mono text-muted">#{item.id}</span>
            <span className="font-bold">{item.year}</span>
            <span className="rounded-pill bg-secondary/10 px-2 py-0.5 font-mono text-[10px] font-semibold tracking-[0.12em] text-secondary">
              {item.tag}
            </span>
            {item.hidden && <HiddenBadge />}
          </p>
          <h3 className="mt-2 break-keep text-base font-bold">{item.title}</h3>
          <p className="mt-1 text-sm leading-relaxed text-ink/75">{item.body}</p>
          <p className="mt-2 break-all text-xs text-muted">
            링크({item.link.kind}): {item.link.label}
            {item.video && <> · 영상: {item.video.label}</>}
          </p>
        </div>
        {!editing && (
          <div className="flex shrink-0 flex-wrap gap-2">
            <button type="button" className={btnOutline} onClick={() => setEditing(true)}>
              <Pencil size={15} aria-hidden="true" /> 고치기
            </button>
            <button type="button" className={btnOutline} onClick={toggleHidden} disabled={busy}>
              {item.hidden ? <Eye size={15} aria-hidden="true" /> : <EyeOff size={15} aria-hidden="true" />}
              {item.hidden ? "다시 보이기" : "숨기기"}
            </button>
          </div>
        )}
      </div>
      {error && <div className="mt-3"><ErrorNote text={error} /></div>}
      {editing && (
        <NowForm
          item={item}
          submitLabel="저장하기"
          onCancel={() => setEditing(false)}
          onSubmit={async (draft) => {
            if (Object.keys(draft.changes).length === 0) {
              setEditing(false); // 바뀐 것이 없으면 보내지 않음
              return;
            }
            onSaved(await adminPatchNow(token, item.id, draft.changes));
            setEditing(false);
          }}
        />
      )}
    </article>
  );
}
