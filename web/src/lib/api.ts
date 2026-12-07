// 이 파일이 하는 일: 서버(FastAPI)와 통하는 유일한 문입니다. (교안 step-3 과 같은 모양)
// 화면은 fetch 를 직접 부르지 않고 여기 함수만 씁니다. 주소·응답 모양은 docs/api.md 를 따릅니다.
import type { AdminLogItem, AdminNowItem, AiProposal, NowChanges, VesselChanges, nowPayload } from "./adminForms";
import type { ChatReply, ChatRole } from "./chat";
import { queryString, type CursorPage } from "./cursorList";
import type { NowEntry } from "./twinships";
import type { AdminVessel, Vessel } from "./types";

export const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000").replace(/\/$/, "");

/** 서버가 오류를 돌려줬을 때(또는 서버에 닿지 못했을 때) 던지는 오류. */
export class ApiError extends Error {
  status: number; // 서버에 닿지 못했으면 0
  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

/** 화면에 보여 줄 오류 문구를 만듭니다. */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  return "알 수 없는 오류가 났어요. 잠시 뒤 다시 시도해 주세요.";
}

// 모든 요청이 지나가는 한 곳. (보낼 것이 있으면 init 으로 POST)
async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, init);
  } catch {
    // 서버가 꺼져 있거나 주소가 틀리면 fetch 자체가 실패합니다.
    throw new ApiError(0, "서버에 연결할 수 없어요.");
  }
  if (!response.ok) {
    let detail = `요청에 실패했어요 (${response.status})`;
    try {
      const data = await response.json();
      if (typeof data?.detail === "string") detail = data.detail;
      // 422(입력 모양이 틀림)는 detail 이 목록으로 옵니다 → 어느 칸인지 알려 줌
      else if (Array.isArray(data?.detail) && data.detail[0]?.loc)
        detail = `입력한 값이 규칙에 맞지 않아요 (${data.detail[0].loc.slice(1).join(" · ")}).`;
    } catch {
      /* 본문이 JSON 이 아니면 기본 문구를 씁니다 */
    }
    throw new ApiError(response.status, detail);
  }
  return (await response.json()) as T;
}

// ---------- 내 주제: 특수선 ----------
// (서버의 /scenes 주소는 남아 있지만, 12-02 부터 웹은 바다 장면 화면을 쓰지 않습니다)
export const getVessels = () => request<Vessel[]>("/vessels");

// ---------- 챗봇(배 설계 도우미) (Gemini 는 서버만 부릅니다) ----------
export const postChat = (messages: { role: ChatRole; text: string }[], vesselSlug: string | null) =>
  request<ChatReply>("/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages, vessel_slug: vesselSlug }),
  });

// ---------- 트윈쉽스 소식 카드 (12-07, 커서로 나눠 받기) ----------
export const getNow = (cursor: number | null, size = 20) =>
  request<CursorPage<NowEntry>>(`/now${queryString({ size, cursor })}`);

// ---------- 관리자 (12-07) — 모든 요청에 관리자 암호 머리글 ----------
// 암호는 이 탭(sessionStorage)에만 두고 주소(쿼리)에는 넣지 않습니다(기록에 남지 않게).

/** 관리자 목록 조건. hidden: null = 모두, true = 숨긴 것만, false = 보이는 것만 */
export type AdminFilter = { q: string; hidden: boolean | null };

function admin<T>(token: string, path: string, method = "GET", body?: unknown) {
  const headers: Record<string, string> = { "X-Admin-Token": token };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  return request<T>(path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
}

export const adminCheck = (token: string) => admin<{ ok: boolean }>(token, "/admin/check");

export const adminListVessels = (token: string, f: AdminFilter, cursor: number | null) =>
  admin<CursorPage<AdminVessel>>(token, `/admin/vessels${queryString({ q: f.q, hidden: f.hidden, size: 20, cursor })}`);

export const adminPatchVessel = (token: string, id: number, changes: VesselChanges) =>
  admin<AdminVessel>(token, `/admin/vessels/${id}`, "PATCH", changes);

export const adminListNow = (token: string, f: AdminFilter, cursor: number | null) =>
  admin<CursorPage<AdminNowItem>>(token, `/admin/now${queryString({ q: f.q, hidden: f.hidden, size: 20, cursor })}`);

export const adminCreateNow = (token: string, item: ReturnType<typeof nowPayload> & { hidden?: boolean }) =>
  admin<AdminNowItem>(token, "/admin/now", "POST", item);

export const adminPatchNow = (token: string, id: number, changes: NowChanges) =>
  admin<AdminNowItem>(token, `/admin/now/${id}`, "PATCH", changes);

/** 변경 기록: 최근 것부터(커서는 '이 번호보다 앞') */
export const adminListLog = (token: string, cursor: number | null) =>
  admin<CursorPage<AdminLogItem>>(token, `/admin/log${queryString({ size: 20, cursor })}`);

/** AI 에게 시키기: 제안만 돌아옵니다. 저장은 화면에서 '적용' 할 때 위 함수들로. */
export const adminAi = (token: string, instruction: string) =>
  admin<AiProposal>(token, "/admin/ai", "POST", { instruction });
