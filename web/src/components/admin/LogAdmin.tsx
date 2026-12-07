"use client";

// 관리자 · 변경 기록 탭: 언제 · 어디서(IP) · 무엇을 바꿨는지 최근 것부터 보여 줍니다.
// 암호 하나를 함께 쓰므로, 잘못 고친 것을 찾아 되돌리거나 모르는 곳에서 바꾼 흔적을 알아채는 데 씁니다. 고치거나 지울 수는 없습니다.
import { Loader2, RotateCw } from "lucide-react";
import { useCallback } from "react";
import { Empty, Loading } from "@/components/States";
import { btnOutline, card } from "@/components/ui";
import { useCursorList } from "@/hooks/useCursorList";
import { adminListLog } from "@/lib/api";
import { logKind, logTime, type AdminLogItem } from "@/lib/adminForms";
import { ErrorNote } from "./Field";

export function LogAdmin({ token, version }: { token: string; version: number }) {
  const fetchPage = useCallback(
    (cursor: number | null) => adminListLog(token, cursor),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- version 은 값이 아니라 "다시 받기" 신호
    [token, version],
  );
  const list = useCursorList<AdminLogItem>(fetchPage);

  if (list.loading) return <Loading text="변경 기록을 불러오는 중이에요..." />;
  if (list.error) {
    return (
      <div className="grid justify-items-start gap-3">
        <ErrorNote text={list.error} />
        <button type="button" className={btnOutline} onClick={list.reload}>
          <RotateCw size={16} aria-hidden="true" /> 다시 시도
        </button>
      </div>
    );
  }
  if (list.items.length === 0) return <Empty title="아직 변경 기록이 없어요" hint="소식 카드나 배 정보를 고치면 여기에 남아요." />;

  return (
    <div className="grid gap-4">
      <p className="text-sm text-muted" aria-live="polite">
        최근 변경부터 보여요. {list.total !== null ? `${list.total}건 중 ${list.items.length}건` : `${list.items.length}건`} · 기록은 고치거나 지울 수 없어요.
      </p>
      <ul className="grid gap-2">
        {list.items.map((item) => (
          <li key={item.id} className={`${card} flex flex-wrap items-baseline gap-x-3 gap-y-1 px-4 py-3 text-sm`}>
            <span className="font-mono text-xs text-muted">{logTime(item.at)}</span>
            <span className="rounded-pill bg-secondary/10 px-2 py-0.5 text-xs font-semibold text-secondary">{logKind(item)}</span>
            <span className="min-w-0 flex-1 basis-48 text-ink">{item.summary}</span>
            {item.who && <span className="font-mono text-[11px] text-muted">{item.who}</span>}
          </li>
        ))}
      </ul>
      {list.moreError && <ErrorNote text={`더 불러오지 못했어요: ${list.moreError}`} />}
      {list.hasMore && (
        <button type="button" className={`${btnOutline} justify-self-center`} onClick={list.loadMore} disabled={list.loadingMore}>
          {list.loadingMore ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : null}
          {list.loadingMore ? "불러오는 중..." : "더 보기"}
        </button>
      )}
    </div>
  );
}
