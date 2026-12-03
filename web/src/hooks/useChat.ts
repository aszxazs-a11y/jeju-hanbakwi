"use client";

// 이 파일이 하는 일: 오른쪽 아래 챗봇(배 설계 도우미)의 대화 상태(쌓인 대화 · 보내는 중 · 오류)를 다룹니다.
// 서버는 lib/api.ts 의 postChat 으로만 부르고, 대화 자르기 · 오류 문구는 lib/chat.ts 의 순수 함수를 씁니다.
import { useCallback, useRef, useState } from "react";
import { ApiError, postChat } from "@/lib/api";
import { buildMessages, chatErrorText, cleanQuestion, type ChatLine } from "@/lib/chat";

export function useChat(vesselSlug: string | null) {
  const [lines, setLines] = useState<ChatLine[]>([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // 답을 기다리는 동안 대화를 비우면, 늦게 온 답을 버리기 위한 번호
  const round = useRef(0);

  /** 질문을 보냅니다. 실패하면 질문을 대화에서 빼고 false (화면은 입력칸에 질문을 되돌려 다시 보낼 수 있게) */
  const send = useCallback(
    async (raw: string) => {
      const q = cleanQuestion(raw);
      if (!q || sending) return false;
      const mine = ++round.current;
      const before = lines;
      setLines([...before, { role: "user", text: q }]);
      setSending(true);
      setError(null);
      try {
        const res = await postChat(buildMessages(before, q), vesselSlug);
        if (mine !== round.current) return true;
        setLines([...before, { role: "user", text: q }, { role: "model", text: res.reply, tools: res.tools }]);
        return true;
      } catch (e) {
        if (mine !== round.current) return true;
        setLines(before);
        setError(e instanceof ApiError ? chatErrorText(e.status, e.message) : chatErrorText(-1, ""));
        return false;
      } finally {
        if (mine === round.current) setSending(false);
      }
    },
    [lines, sending, vesselSlug],
  );

  const reset = useCallback(() => {
    round.current++;
    setLines([]);
    setSending(false);
    setError(null);
  }, []);

  return { lines, sending, error, send, reset };
}
