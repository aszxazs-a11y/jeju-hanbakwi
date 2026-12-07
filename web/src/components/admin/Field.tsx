// 관리자 입력 칸 하나: 이름표 + 칸 + 글자 수 + 틀렸을 때 안내. 모든 관리자 폼이 같은 모양을 씁니다.
import { useId } from "react";

type Props = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  max?: number; // 있으면 "12 / 40" 글자 수를 보여 줌
  multiline?: boolean;
  placeholder?: string;
  inputMode?: "text" | "decimal" | "url" | "numeric";
};

export function Field({ label, value, onChange, error, max, multiline, placeholder, inputMode }: Props) {
  const id = useId();
  const errorId = `${id}-error`;
  const common = {
    id,
    value,
    placeholder,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? errorId : undefined,
    className: `w-full rounded-card border bg-surface px-3 py-2 text-sm placeholder:text-muted focus:border-secondary focus:outline-none ${
      error ? "border-danger" : "border-line"
    }`,
  };
  const over = max !== undefined && value.trim().length > max;
  return (
    <div className="grid gap-1">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-xs font-semibold text-ink">
          {label}
        </label>
        {max !== undefined && (
          <span className={`font-mono text-[11px] ${over ? "text-danger" : "text-muted"}`}>
            {value.trim().length} / {max}
          </span>
        )}
      </div>
      {multiline ? (
        <textarea {...common} rows={3} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input {...common} inputMode={inputMode} onChange={(e) => onChange(e.target.value)} />
      )}
      {error && (
        <p id={errorId} className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

/** 숨김 표시 딱지 */
export function HiddenBadge() {
  return (
    <span className="inline-flex shrink-0 items-center rounded-pill border border-ink/30 bg-ink/5 px-2 py-0.5 text-[11px] font-semibold text-ink/70">
      숨김
    </span>
  );
}

/** 저장 실패 · 서버 오류 안내 */
export function ErrorNote({ text }: { text: string }) {
  return (
    <p role="alert" className="rounded-card border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">
      {text}
    </p>
  );
}
