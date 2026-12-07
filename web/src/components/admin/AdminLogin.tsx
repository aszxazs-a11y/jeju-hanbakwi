"use client";

// 관리자 들어가기: 암호를 서버(/admin/check)에 확인받은 뒤에만 이 탭에 기억합니다.
import { Lock } from "lucide-react";
import { useState } from "react";
import { btnPrimary, card } from "@/components/ui";
import { adminCheck, errorMessage } from "@/lib/api";
import { ErrorNote } from "./Field";

export function AdminLogin({ onEnter }: { onEnter: (token: string) => void }) {
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!token.trim()) return;
    setBusy(true);
    setError(null);
    try {
      await adminCheck(token.trim());
      onEnter(token.trim());
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className={`${card} mx-auto grid w-full max-w-md gap-4 p-6`}>
      <h1 className="flex items-center gap-2 text-xl font-bold">
        <Lock size={20} aria-hidden="true" /> 관리자 들어가기
      </h1>
      <p className="text-sm text-muted">
        배 정보와 홈 소식 카드를 고치는 곳이에요. 서버에 정해 둔 관리자 암호를 넣어 주세요. 암호는 이 탭을 닫으면 지워져요.
      </p>
      <label className="grid gap-1 text-xs font-semibold">
        관리자 암호
        <input
          type="password"
          autoComplete="current-password"
          value={token}
          onChange={(e) => setToken(e.target.value)}
          className="rounded-pill border border-line bg-surface px-4 py-2.5 text-sm font-normal focus:border-secondary focus:outline-none"
        />
      </label>
      {error && <ErrorNote text={error} />}
      <button type="submit" className={btnPrimary} disabled={busy || !token.trim()}>
        {busy ? "확인하는 중..." : "들어가기"}
      </button>
    </form>
  );
}
