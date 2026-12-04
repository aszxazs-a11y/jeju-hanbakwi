"use client";

// 이 파일이 하는 일: 챗봇 개인정보 동의를 이 브라우저(localStorage)에 남기고 읽습니다.
// 동의 창(ChatWidget)과 처리방침 페이지의 '동의 철회'가 같은 값을 보도록, 바뀌면 알림을 보냅니다.
// 글과 판단(버전이 맞는지)은 lib/privacy.ts 의 순수 함수를 씁니다.
import { useCallback, useSyncExternalStore } from "react";
import { CONSENT_STORAGE_KEY, makeConsent, parseConsent } from "@/lib/privacy";

const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener); // 다른 탭에서 바꾼 것도 따라감
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

// 저장소를 못 쓰는 브라우저(사생활 모드 등)에서는 이 탭이 열려 있는 동안만 기억합니다
let memory: string | null = null;

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(CONSENT_STORAGE_KEY) ?? memory;
  } catch {
    return memory;
  }
}

export function useConsent() {
  // 같은 글이면 같은 값 → 다시 그리지 않음. 서버에서 그릴 때는 '아직 모름'(null)
  const raw = useSyncExternalStore(subscribe, readRaw, () => null);
  const record = parseConsent(raw);

  const agree = useCallback(() => {
    memory = JSON.stringify(makeConsent(new Date()));
    try {
      window.localStorage.setItem(CONSENT_STORAGE_KEY, memory);
    } catch {
      // 저장소를 못 쓰면 memory 로만 기억(다음 방문에 다시 물어봄)
    }
    notify();
  }, []);

  const withdraw = useCallback(() => {
    memory = null;
    try {
      window.localStorage.removeItem(CONSENT_STORAGE_KEY);
    } catch {
      // 지울 것이 없음
    }
    notify();
  }, []);

  return { agreed: record !== null, agreedAt: record?.agreedAt ?? null, agree, withdraw };
}
