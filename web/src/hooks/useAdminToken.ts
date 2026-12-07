"use client";

// 이 파일이 하는 일: 관리자 암호를 이 탭(sessionStorage)에만 기억합니다.
// 탭을 닫으면 지워지고(공용 PC 에서 남지 않게), 다른 탭 · 다음 방문에는 다시 넣습니다.
// 암호가 맞는지는 서버(/admin/check)가 판단합니다 — 화면은 기억만 합니다.
import { useCallback, useSyncExternalStore } from "react";

const KEY = "admin-token";
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

let memory: string | null = null; // 저장소를 못 쓰는 브라우저에서는 이 화면이 열려 있는 동안만

function read(): string | null {
  try {
    return window.sessionStorage.getItem(KEY) ?? memory;
  } catch {
    return memory;
  }
}

export function useAdminToken() {
  // 서버에서 그릴 때는 '아직 모름'(null) → 로그인 칸이 잠깐 보였다가 바뀔 수 있음
  const token = useSyncExternalStore(subscribe, read, () => null);

  const save = useCallback((value: string) => {
    memory = value;
    try {
      window.sessionStorage.setItem(KEY, value);
    } catch {
      // memory 로만 기억
    }
    notify();
  }, []);

  const clear = useCallback(() => {
    memory = null;
    try {
      window.sessionStorage.removeItem(KEY);
    } catch {
      // 지울 것이 없음
    }
    notify();
  }, []);

  return { token, save, clear };
}
