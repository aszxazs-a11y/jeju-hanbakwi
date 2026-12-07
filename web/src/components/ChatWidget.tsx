"use client";

// 오른쪽 아래 동그라미 챗봇(배 설계 도우미). 모든 화면에 떠 있고, 누르면 작은 대화창이 열립니다.
// 화면 → hooks/useChat → lib/api.ts(POST /chat) → 서버가 Gemini 를 부름(화면은 Gemini 를 직접 부르지 않음).
// 쇼룸에서 보고 있는 배(lib/chatVessel)가 있으면 "이 배" 로 물을 수 있습니다.
// 동그라미는 끌어서 아무 데나 옮길 수 있고(자리는 이 브라우저에 기억), 넓은 화면에서는 대화창도 머리를 잡고 옮깁니다.
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import type { CSSProperties } from "react";
import { ArrowUp, LocateFixed, MessageCircle, RotateCcw, Search, X } from "lucide-react";
import { ConsentGate } from "@/components/ConsentGate";
import { useChat } from "@/hooks/useChat";
import { BUTTON_SIZE, useChatButtonPosition, useDragMove, useViewport } from "@/hooks/useChatPosition";
import { useConsent } from "@/hooks/useConsent";
import { useVessels } from "@/hooks/useVessels";
import { CHAT } from "@/lib/brand";
import { CHAT_MAX_LEN, plainText, suggestions, toolLabel } from "@/lib/chat";
import { WIDE_MIN, clampPoint, panelPlacement, panelSize } from "@/lib/chatPosition";
import type { Point } from "@/lib/chatPosition";
import { getChatVessel, subscribeChatVessel } from "@/lib/chatVessel";

/** 옮긴 자리를 CSS 로(처음 자리를 정한 right · bottom 은 풀어 줌) */
const placeStyle = (p: Point | null): CSSProperties | undefined =>
  p ? { left: p.x, top: p.y, right: "auto", bottom: "auto" } : undefined;

export function ChatWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const vessel = useSyncExternalStore(subscribeChatVessel, getChatVessel, () => null);
  // 대화는 창을 닫았다 열어도 남도록 바깥(늘 떠 있는 쪽)에서 들고 있습니다
  const chat = useChat(vessel?.slug ?? null);

  // 끌어서 옮기기: 동그라미 자리는 저장, 대화창 자리는 이 탭에서만(동그라미를 옮기면 다시 동그라미 옆으로)
  const buttonRef = useRef<HTMLButtonElement>(null);
  const button = useChatButtonPosition();
  const view = useViewport();
  const wide = view !== null && view.width >= WIDE_MIN;
  const [panelPos, setPanelPos] = useState<Point | null>(null);
  const buttonDrag = useDragMove(buttonRef, (p, done) => {
    button.move(p, done);
    setPanelPos(null);
  });

  // 좁은 폰에서는 대화창이 거의 꽉 차므로 CSS 자리 그대로(옮기지 않음)
  let panelPoint: Point | null = null;
  if (wide && view) {
    const size = panelSize(view);
    if (panelPos) panelPoint = clampPoint(panelPos, size, view);
    else if (button.position) panelPoint = panelPlacement({ ...button.position, ...BUTTON_SIZE }, size, view);
  }
  const moved = button.position !== null || panelPos !== null;

  // Esc 로 닫기
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // 앱 안 웹뷰 화면(/embed/…)에는 띄우지 않음(앱에는 앱의 챗봇이 따로)
  if (pathname.startsWith("/embed")) return null;

  return (
    <>
      {open && (
        <ChatPanel
          chat={chat}
          vessel={vessel}
          onClose={() => setOpen(false)}
          place={panelPoint}
          onMove={wide ? setPanelPos : null}
          onResetPlace={
            moved
              ? () => {
                  button.reset();
                  setPanelPos(null);
                }
              : null
          }
        />
      )}
      <button
        ref={buttonRef}
        type="button"
        {...buttonDrag.handlers}
        onClick={() => {
          if (buttonDrag.wasDragged()) return; // 끌고 놓은 것은 열기 · 닫기가 아님
          setOpen((o) => !o);
        }}
        aria-expanded={open}
        aria-label={open ? "챗봇 닫기" : CHAT.button}
        title={`${open ? "챗봇 닫기" : CHAT.button} · 끌어서 옮길 수 있어요`}
        style={placeStyle(button.position)}
        className="fixed bottom-20 right-4 z-40 flex h-14 w-14 cursor-grab touch-none select-none items-center justify-center rounded-pill border border-night/10 bg-primary text-ink shadow-lg transition-colors hover:bg-primary-dark active:cursor-grabbing md:bottom-6 md:right-6"
      >
        {open ? <X size={24} aria-hidden="true" /> : <MessageCircle size={26} aria-hidden="true" />}
      </button>
    </>
  );
}

type PanelProps = {
  chat: ReturnType<typeof useChat>;
  vessel: ReturnType<typeof getChatVessel>;
  onClose: () => void;
  /** 넓은 화면에서 옮긴 자리(null 이면 CSS 처음 자리) */
  place: Point | null;
  /** 머리를 잡고 끌 때(좁은 화면에서는 null → 끌지 않음) */
  onMove: ((p: Point) => void) | null;
  /** 옮긴 적이 있으면 '처음 자리로' 단추 */
  onResetPlace: (() => void) | null;
};

/** 열린 대화창. 열려 있을 때만 그리므로 배 이름 목록(근거 이름표용)도 이때만 불러옵니다. */
function ChatPanel({ chat, vessel, onClose, place, onMove, onResetPlace }: PanelProps) {
  const { lines, sending, error, send, reset } = chat;
  // 처음 쓰는 사람은 개인정보 동의부터(동의 전에는 질문 칸 · 추천 질문을 그리지 않아 아무것도 보내지 않음)
  const consent = useConsent();
  const { vessels } = useVessels();
  const [input, setInput] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const panel = useRef<HTMLElement>(null);
  const drag = useDragMove(panel, (p) => onMove?.(p));
  const nameOf = (s: string) => vessels.find((v) => v.slug === s)?.name;

  useEffect(() => field.current?.focus(), [consent.agreed]);
  // 새 말이 오면 대화 칸만 맨 아래로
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
    <section
      ref={panel}
      style={placeStyle(place)}
      role="dialog"
      aria-label={CHAT.title}
      className="fixed inset-x-2 bottom-36 top-16 z-40 flex flex-col overflow-hidden rounded-card border border-line bg-surface shadow-xl md:inset-x-auto md:bottom-24 md:right-6 md:top-auto md:h-[min(560px,calc(100vh-8rem))] md:w-[380px]"
    >
      <header
        {...(onMove ? drag.handlers : {})}
        title={onMove ? "끌어서 옮길 수 있어요" : undefined}
        className={`flex items-center justify-between gap-3 bg-night px-4 py-3 text-mist ${onMove ? "cursor-move touch-none select-none" : ""}`}
      >
        <div className="min-w-0">
          <p className="text-sm font-bold">{CHAT.title}</p>
          <p className="truncate font-mono text-[10px] tracking-[0.08em] text-primary">
            {vessel ? `지금 보는 배 · ${vessel.name}` : "배 5척 · 개념 도면"}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {onResetPlace && (
            <button type="button" onClick={onResetPlace} aria-label="챗봇 처음 자리로" title="챗봇 처음 자리로" className="rounded-pill p-2 text-mist/70 hover:text-primary">
              <LocateFixed size={16} aria-hidden="true" />
            </button>
          )}
          {lines.length > 0 && (
            <button type="button" onClick={reset} aria-label="대화 지우기" title="대화 지우기" className="rounded-pill p-2 text-mist/70 hover:text-primary">
              <RotateCcw size={16} aria-hidden="true" />
            </button>
          )}
          <button type="button" onClick={onClose} aria-label="챗봇 닫기" className="rounded-pill p-2 text-mist/70 hover:text-primary">
            <X size={18} aria-hidden="true" />
          </button>
        </div>
      </header>

      {!consent.agreed ? (
        <ConsentGate
          onAgree={() => {
            reset(); // 동의를 거뒀다가 다시 하면 예전 대화는 지우고 새로 시작
            consent.agree();
          }}
          onDecline={onClose}
        />
      ) : (
        <>
        <div ref={box} aria-live="polite" className="flex-1 space-y-3 overflow-y-auto bg-sand p-4">
          {/* 첫인사 + 추천 질문 */}
          <p className="rounded-card border border-line bg-surface px-3.5 py-2.5 text-sm leading-relaxed text-ink">{CHAT.greeting}</p>
          {lines.length === 0 && (
            <div className="flex flex-wrap gap-1.5">
              {suggestions(vessel?.name).map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={sending}
                  onClick={() => submit(q)}
                  className="rounded-pill border border-secondary/40 bg-surface px-3 py-1.5 text-xs font-medium text-secondary hover:border-secondary"
                >
                  {q}
                </button>
              ))}
            </div>
          )}

          {lines.map((line, i) =>
            line.role === "user" ? (
              <div key={i} className="flex justify-end">
                <p className="max-w-[85%] whitespace-pre-wrap rounded-card bg-night px-3.5 py-2 text-sm text-mist">{line.text}</p>
              </div>
            ) : (
              <div key={i} className="max-w-[92%]">
                {/* AI 가 무엇을 찾아보고 답했는지(근거) */}
                {line.tools && line.tools.length > 0 && (
                  <ul className="mb-1 flex flex-wrap gap-1">
                    {line.tools.map((t, j) => (
                      <li key={j} className="inline-flex items-center gap-1 rounded-pill bg-secondary/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-secondary">
                        <Search size={10} aria-hidden="true" />
                        {toolLabel(t, nameOf)}
                      </li>
                    ))}
                  </ul>
                )}
                <p className="whitespace-pre-wrap rounded-card border border-line bg-surface px-3.5 py-2.5 text-sm leading-relaxed text-ink">
                  {plainText(line.text)}
                </p>
              </div>
            ),
          )}

          {sending && (
            <p role="status" className="animate-pulse text-xs text-muted">
              배 자료를 찾아보고 답을 만드는 중이에요...
            </p>
          )}
        </div>

        {error && (
          <p role="alert" className="border-t border-line px-4 py-2 text-xs font-semibold text-primary-dark">
            {error}
          </p>
        )}

        <form
          className="flex items-center gap-2 border-t border-line p-2.5"
          onSubmit={(e) => {
            e.preventDefault();
            submit(input);
          }}
        >
          <label htmlFor="chat-q" className="sr-only">
            질문
          </label>
          <input
            id="chat-q"
            ref={field}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            maxLength={CHAT_MAX_LEN}
            placeholder={vessel ? "이 배에 대해 물어보세요" : "예: GA 도면이 뭐야?"}
            className="min-w-0 flex-1 rounded-pill border border-line bg-sand px-3.5 py-2 text-sm placeholder:text-muted"
          />
          <button
            type="submit"
            disabled={sending || input.trim().length === 0}
            aria-label="보내기"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-pill bg-primary text-ink transition-colors hover:bg-primary-dark disabled:opacity-40"
          >
            <ArrowUp size={16} aria-hidden="true" />
          </button>
        </form>
        <p className="px-3 pb-2 text-[10px] leading-snug text-muted">{CHAT.caution}</p>
        </>
      )}
    </section>
  );
}
