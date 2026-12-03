"use client";

// 점검 LAB: 배 설계 상담 챗봇. 쇼룸의 배 5척 · 개념 도면에 대해 묻고, AI 가 서버의 배 자료 · 용어집을 찾아 답합니다.
// 화면 → hooks/useChat → lib/api.ts(POST /chat) → 서버가 Gemini 를 부름(화면은 Gemini 를 직접 부르지 않음).
import { useEffect, useRef, useState } from "react";
import { ArrowUp, RotateCcw, Search, Ship } from "lucide-react";
import { DataSourceNote } from "@/components/DataSourceNote";
import { chip, eyebrow, headline } from "@/components/ui";
import { useChat } from "@/hooks/useChat";
import { useVessels } from "@/hooks/useVessels";
import { LAB } from "@/lib/brand";
import { CHAT_MAX_LEN, plainText, suggestions, toolLabel } from "@/lib/chat";

export default function LabPage() {
  const { vessels, fromServer, error: vesselError } = useVessels();
  // "이 배" 가 가리킬 배. 고르지 않으면 배 5척 전체에 대해 묻기
  const [slug, setSlug] = useState<string | null>(null);
  const picked = vessels.find((v) => v.slug === slug);
  const { lines, sending, error, send, reset } = useChat(slug);
  const [input, setInput] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const nameOf = (s: string) => vessels.find((v) => v.slug === s)?.name;
  const [lineA, lineB] = LAB.headline;

  // 새 말이 오면 대화 칸만 맨 아래로(페이지 전체는 움직이지 않게)
  useEffect(() => {
    const el = box.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lines.length, sending]);

  const submit = async (text: string) => {
    setInput("");
    const ok = await send(text);
    if (!ok) setInput(text); // 실패하면 질문을 입력칸에 되돌려 다시 보낼 수 있게
  };

  return (
    <div className="py-6 md:py-10">
      <p className={eyebrow}>{LAB.eyebrow}</p>
      <h1 className={`${headline} mt-4 text-3xl md:text-5xl`}>
        {lineA}
        <br />
        <span className="text-secondary">{lineB}</span>
      </h1>
      <p className="mt-4 max-w-2xl leading-relaxed text-muted">{LAB.intro}</p>

      {/* 어느 배에 대해 물을지: 고르면 "이 배" 로 물을 수 있음 */}
      <div role="group" aria-label="물어볼 배 고르기" className="no-scrollbar mt-6 flex gap-2 overflow-x-auto pb-1">
        <button type="button" aria-pressed={slug === null} onClick={() => setSlug(null)} className={chip(slug === null)}>
          배 5척 전체
        </button>
        {vessels.map((v) => (
          <button key={v.slug} type="button" aria-pressed={slug === v.slug} onClick={() => setSlug(v.slug)} className={chip(slug === v.slug)}>
            {v.name}
          </button>
        ))}
      </div>
      {!fromServer && (
        <div className="mt-2">
          <DataSourceNote fromServer={fromServer} error={vesselError} />
        </div>
      )}

      <section aria-label="상담 대화" className="mt-4 rounded-card border border-line bg-surface">
        <div ref={box} aria-live="polite" className="h-[52vh] min-h-[320px] space-y-4 overflow-y-auto p-4 md:p-6">
          {lines.length === 0 && (
            <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
              <Ship size={32} className="text-secondary" aria-hidden="true" />
              <p className="text-sm text-muted">{picked ? `${picked.name}에 대해` : "배 다섯 척과 도면에 대해"} 물어보세요. 예를 들면,</p>
              <div className="flex flex-wrap justify-center gap-2">
                {suggestions(picked?.name).map((q) => (
                  <button key={q} type="button" disabled={sending} onClick={() => submit(q)} className={chip(false)}>
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {lines.map((line, i) =>
            line.role === "user" ? (
              <div key={i} className="flex justify-end">
                <p className="max-w-[85%] whitespace-pre-wrap rounded-card bg-night px-4 py-2.5 text-[15px] text-mist">{line.text}</p>
              </div>
            ) : (
              <div key={i} className="max-w-[90%]">
                {/* AI 가 무엇을 찾아보고 답했는지(근거) 먼저 보여 줌 */}
                {line.tools && line.tools.length > 0 && (
                  <ul className="mb-1.5 flex flex-wrap gap-1.5">
                    {line.tools.map((t, j) => (
                      <li
                        key={j}
                        className="inline-flex items-center gap-1 rounded-pill bg-secondary/10 px-2.5 py-1 font-mono text-[10px] font-semibold tracking-[0.06em] text-secondary"
                      >
                        <Search size={11} aria-hidden="true" />
                        {toolLabel(t, nameOf)}
                      </li>
                    ))}
                  </ul>
                )}
                <p className="whitespace-pre-wrap rounded-card border border-line bg-sand px-4 py-3 text-[15px] leading-relaxed text-ink">
                  {plainText(line.text)}
                </p>
              </div>
            ),
          )}

          {sending && (
            <p role="status" className="animate-pulse text-sm text-muted">
              배 자료를 찾아보고 답을 만드는 중이에요...
            </p>
          )}
        </div>

        {error && (
          <p role="alert" className="border-t border-line px-4 py-2.5 text-sm font-semibold text-primary-dark md:px-6">
            {error}
          </p>
        )}

        {/* 입력칸: Enter 로 보내기, 500자 제한(서버와 같은 약속) */}
        <form
          className="flex items-center gap-2 border-t border-line p-3 md:p-4"
          onSubmit={(e) => {
            e.preventDefault();
            submit(input);
          }}
        >
          <label htmlFor="lab-q" className="sr-only">
            질문
          </label>
          <input
            id="lab-q"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            maxLength={CHAT_MAX_LEN}
            placeholder={picked ? `${picked.name}에 대해 물어보세요` : "예: GA 도면이 뭐야?"}
            className="min-w-0 flex-1 rounded-pill border border-line bg-sand px-4 py-2.5 text-sm placeholder:text-muted"
          />
          <span className="hidden font-mono text-[10px] text-muted sm:inline">
            {input.length}/{CHAT_MAX_LEN}
          </span>
          <button
            type="submit"
            disabled={sending || input.trim().length === 0}
            aria-label="보내기"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-pill bg-primary text-ink transition-colors hover:bg-primary-dark disabled:opacity-40"
          >
            <ArrowUp size={18} aria-hidden="true" />
          </button>
          {lines.length > 0 && (
            <button
              type="button"
              onClick={reset}
              aria-label="대화 지우기"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-pill border border-line text-muted hover:border-ink hover:text-ink"
            >
              <RotateCcw size={16} aria-hidden="true" />
            </button>
          )}
        </form>
      </section>

      <p className="mt-3 text-xs leading-relaxed text-muted">{LAB.caution}</p>
    </div>
  );
}
