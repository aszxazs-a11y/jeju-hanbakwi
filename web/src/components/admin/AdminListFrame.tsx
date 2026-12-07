"use client";

// 관리자 목록 틀: 검색 · 숨김 필터 → 목록 → "더 보기". 소식 카드와 배 목록이 같이 씁니다.
// 불러오는 중 · 결과 없음 · 오류(다시 시도) 상태를 늘 보여 줍니다. (수업 D6-1 · D6-2 체크리스트)
import { Loader2, RotateCw } from "lucide-react";
import type { ReactNode } from "react";
import { SearchBar } from "@/components/SearchBar";
import { Empty, Loading } from "@/components/States";
import { btnOutline, chip } from "@/components/ui";
import type { AdminFilter } from "@/lib/api";
import type { CursorList } from "@/hooks/useCursorList";
import { ErrorNote } from "./Field";

const HIDDEN_CHOICES: { label: string; value: boolean | null }[] = [
  { label: "전체", value: null },
  { label: "보이는 것", value: false },
  { label: "숨긴 것", value: true },
];

type Props<T extends { id: number }> = {
  what: string; // "소식 카드" · "배"
  filter: AdminFilter;
  onFilter: (filter: AdminFilter) => void;
  list: CursorList<T>;
  placeholder: string;
  toolbar?: ReactNode; // 오른쪽 위 단추(추가 등)
  children: (item: T) => ReactNode; // 한 줄 그리기
};

export function AdminListFrame<T extends { id: number }>({ what, filter, onFilter, list, placeholder, toolbar, children }: Props<T>) {
  const filtered = filter.q !== "" || filter.hidden !== null;
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1 basis-64">
          {/* key: 조건을 지우면 검색 칸도 새로 만들어 글자를 비움 */}
          <SearchBar
            key={filter.q}
            initial={filter.q}
            placeholder={placeholder}
            label={`${what} 검색`}
            onSearch={(q) => onFilter({ ...filter, q })}
          />
        </div>
        {toolbar}
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="숨김 여부로 거르기">
        {HIDDEN_CHOICES.map((choice) => (
          <button
            key={choice.label}
            type="button"
            aria-pressed={filter.hidden === choice.value}
            className={chip(filter.hidden === choice.value)}
            onClick={() => onFilter({ ...filter, hidden: choice.value })}
          >
            {choice.label}
          </button>
        ))}
      </div>

      {list.loading ? (
        <Loading text={`${what} 목록을 불러오는 중이에요...`} />
      ) : list.error ? (
        <div className="grid justify-items-start gap-3">
          <ErrorNote text={list.error} />
          <button type="button" className={btnOutline} onClick={list.reload}>
            <RotateCw size={16} aria-hidden="true" /> 다시 시도
          </button>
        </div>
      ) : list.items.length === 0 ? (
        <Empty
          title={filtered ? `조건에 맞는 ${what}이(가) 없어요` : `아직 ${what}이(가) 없어요`}
          hint={filtered ? "검색어를 지우거나 '전체'를 눌러 보세요." : undefined}
        />
      ) : (
        <>
          <p className="text-sm text-muted" aria-live="polite">
            {list.total !== null ? `${list.total}개 중 ${list.items.length}개를 보고 있어요` : `${list.items.length}개`}
          </p>
          <ul className="grid gap-3">
            {list.items.map((item) => (
              <li key={item.id}>{children(item)}</li>
            ))}
          </ul>
          {list.moreError && <ErrorNote text={`더 불러오지 못했어요: ${list.moreError}`} />}
          {list.hasMore && (
            <button type="button" className={`${btnOutline} justify-self-center`} onClick={list.loadMore} disabled={list.loadingMore}>
              {list.loadingMore ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : null}
              {list.loadingMore ? "불러오는 중..." : "더 보기"}
            </button>
          )}
        </>
      )}
    </div>
  );
}
