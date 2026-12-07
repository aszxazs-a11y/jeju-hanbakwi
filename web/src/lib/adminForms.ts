// 이 파일이 하는 일: 관리자 화면의 입력 칸 검사와 "서버에 보낼 값" 만들기 (순수 함수).
// 규칙은 서버(api/schemas.py 의 NowCreate · NowPatch · VesselPatch)와 같습니다.
// 화면에서 먼저 막아 바로 안내하고, 서버가 한 번 더 막습니다(화면 검사는 건너뛸 수 있으므로).
import type { NowEntry, NowLink } from "./twinships";
import type { AdminVessel } from "./types";

export const LIMITS = { tag: 20, title: 40, body: 200, label: 60, name: 30, role: 300, why: 400, credit: 200 } as const;
export const LENGTH_RANGE = [3, 120] as const; // 가정 길이(m)
export const BEAM_RANGE = [1, 40] as const; // 가정 폭(m)

/** 관리자 화면의 소식 카드: 공개 카드 + 숨김 여부 */
export type AdminNowItem = NowEntry & { hidden: boolean; updated_at: string | null };

/** 틀린 칸 → 안내 문구. 비어 있으면 통과 */
export type FieldErrors = Record<string, string>;

const isHttps = (text: string) => /^https:\/\/\S+$/.test(text);

/** 받침이 있으면 앞 조사, 없으면 뒤 조사: josa("제목", "을", "를") → "제목을". 한글이 아니면 "을(를)" 꼴 */
export function josa(word: string, withFinal: string, withoutFinal: string): string {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  if (code < 0 || code > 11171) return `${word}${withFinal}(${withoutFinal})`;
  return `${word}${code % 28 === 0 ? withoutFinal : withFinal}`;
}

function needText(errors: FieldErrors, key: string, value: string, name: string, max: number) {
  if (!value.trim()) errors[key] = `${josa(name, "을", "를")} 적어 주세요.`;
  else if (value.trim().length > max) errors[key] = `${josa(name, "은", "는")} ${max}자까지예요. 지금 ${value.trim().length}자.`;
}

function needUrl(errors: FieldErrors, key: string, value: string) {
  if (!isHttps(value.trim())) errors[key] = "주소는 https:// 로 시작하고 빈칸이 없어야 해요.";
}

// ---------- 소식 카드 ----------

/** 입력 칸 그대로의 글자들(폼 상태) */
export type NowDraft = {
  year: string;
  tag: string;
  title: string;
  body: string;
  linkHref: string;
  linkKind: NowLink["kind"];
  linkLabel: string;
  videoHref: string;
  videoLabel: string;
};

export function nowDraft(item?: NowEntry): NowDraft {
  return {
    year: item?.year ?? String(new Date().getFullYear()),
    tag: item?.tag ?? "",
    title: item?.title ?? "",
    body: item?.body ?? "",
    linkHref: item?.link.href ?? "https://",
    linkKind: item?.link.kind ?? "news",
    linkLabel: item?.link.label ?? "",
    videoHref: item?.video?.href ?? "",
    videoLabel: item?.video?.label ?? "",
  };
}

export function validateNow(d: NowDraft): FieldErrors {
  const errors: FieldErrors = {};
  if (!/^20[2-3]\d$/.test(d.year.trim())) errors.year = "연도는 2020~2039 사이 네 자리로 적어 주세요.";
  needText(errors, "tag", d.tag, "꼬리표", LIMITS.tag);
  needText(errors, "title", d.title, "제목", LIMITS.title);
  needText(errors, "body", d.body, "설명", LIMITS.body);
  needUrl(errors, "linkHref", d.linkHref);
  needText(errors, "linkLabel", d.linkLabel, "링크 이름표", LIMITS.label);
  // 영상은 둘 다 비우거나(없음) 주소를 넣거나
  if (d.videoHref.trim()) {
    needUrl(errors, "videoHref", d.videoHref);
    needText(errors, "videoLabel", d.videoLabel, "영상 이름표", LIMITS.label);
  } else if (d.videoLabel.trim()) {
    errors.videoHref = "영상 이름표를 적었으면 영상 주소도 적어 주세요. 영상이 없으면 둘 다 비워요.";
  }
  return errors;
}

/** 추가(POST /admin/now)에 보낼 값 */
export function nowPayload(d: NowDraft) {
  const video = d.videoHref.trim()
    ? { href: d.videoHref.trim(), kind: "video" as const, label: d.videoLabel.trim() }
    : null;
  return {
    year: d.year.trim(),
    tag: d.tag.trim(),
    title: d.title.trim(),
    body: d.body.trim(),
    link: { href: d.linkHref.trim(), kind: d.linkKind, label: d.linkLabel.trim() },
    video,
  };
}

export type NowChanges = Partial<ReturnType<typeof nowPayload> & { hidden: boolean }>;

/** 고치기(PATCH)에 보낼 값: 바뀐 칸만. 아무것도 안 바뀌었으면 빈 객체 */
export function nowChanges(before: NowEntry, d: NowDraft): NowChanges {
  const after = nowPayload(d);
  const changes: NowChanges = {};
  if (after.year !== before.year) changes.year = after.year;
  if (after.tag !== before.tag) changes.tag = after.tag;
  if (after.title !== before.title) changes.title = after.title;
  if (after.body !== before.body) changes.body = after.body;
  if (JSON.stringify(after.link) !== JSON.stringify(before.link)) changes.link = after.link;
  if (JSON.stringify(after.video) !== JSON.stringify(before.video ?? null)) changes.video = after.video;
  return changes;
}

// ---------- 배 ----------

export type VesselDraft = {
  name: string;
  role: string;
  why: string;
  length: string; // 숫자 칸도 입력 중에는 글자
  beam: string;
  imageCredit: string;
  sourceUrl: string;
};

export function vesselDraft(v: AdminVessel): VesselDraft {
  return {
    name: v.name,
    role: v.role,
    why: v.why,
    length: v.assumed_length_m === null ? "" : String(v.assumed_length_m),
    beam: v.assumed_beam_m === null ? "" : String(v.assumed_beam_m),
    imageCredit: v.image_credit ?? "",
    sourceUrl: v.source_url ?? "",
  };
}

function needNumber(errors: FieldErrors, key: string, value: string, name: string, [min, max]: readonly [number, number]) {
  const n = Number(value);
  if (!value.trim() || !Number.isFinite(n) || n < min || n > max) errors[key] = `${josa(name, "은", "는")} ${min}~${max} 사이 숫자로 적어 주세요.`;
}

export function validateVessel(d: VesselDraft): FieldErrors {
  const errors: FieldErrors = {};
  needText(errors, "name", d.name, "배 이름", LIMITS.name);
  needText(errors, "role", d.role, "하는 일", LIMITS.role);
  needText(errors, "why", d.why, "필요한 까닭", LIMITS.why);
  needNumber(errors, "length", d.length, "가정 길이(m)", LENGTH_RANGE);
  needNumber(errors, "beam", d.beam, "가정 폭(m)", BEAM_RANGE);
  if (d.imageCredit.trim().length > LIMITS.credit) errors.imageCredit = `그림 출처는 ${LIMITS.credit}자까지예요.`;
  if (d.sourceUrl.trim()) needUrl(errors, "sourceUrl", d.sourceUrl);
  return errors;
}

export type VesselChanges = Partial<{
  name: string;
  role: string;
  why: string;
  assumed_length_m: number;
  assumed_beam_m: number;
  image_credit: string | null;
  source_url: string | null;
  hidden: boolean;
}>;

/** 배 고치기(PATCH)에 보낼 값: 바뀐 칸만 */
export function vesselChanges(before: AdminVessel, d: VesselDraft): VesselChanges {
  const changes: VesselChanges = {};
  if (d.name.trim() !== before.name) changes.name = d.name.trim();
  if (d.role.trim() !== before.role) changes.role = d.role.trim();
  if (d.why.trim() !== before.why) changes.why = d.why.trim();
  if (Number(d.length) !== before.assumed_length_m) changes.assumed_length_m = Number(d.length);
  if (Number(d.beam) !== before.assumed_beam_m) changes.assumed_beam_m = Number(d.beam);
  const credit = d.imageCredit.trim() || null;
  if (credit !== (before.image_credit ?? null)) changes.image_credit = credit;
  const source = d.sourceUrl.trim() || null;
  if (source !== (before.source_url ?? null)) changes.source_url = source;
  return changes;
}

// ---------- AI 제안 (POST /admin/ai) ----------

export type AiAction =
  | { op: "create_now"; target_id: null; data: ReturnType<typeof nowPayload> & { hidden?: boolean }; before: null }
  | { op: "update_now"; target_id: number; data: NowChanges; before: Record<string, unknown> }
  | { op: "update_vessel"; target_id: number; data: VesselChanges; before: Record<string, unknown> };

export type AiProposal = { summary: string; actions: AiAction[]; dropped: string[]; model: string; elapsed_ms: number };

/** 칸 이름 → 화면에 보일 우리말 이름 (AI 제안에서 무엇이 바뀌는지 보여 줄 때) */
export const FIELD_NAMES: Record<string, string> = {
  year: "연도", tag: "꼬리표", title: "제목", body: "설명", link: "링크", video: "영상", hidden: "숨김",
  name: "배 이름", role: "하는 일", why: "필요한 까닭", assumed_length_m: "가정 길이(m)", assumed_beam_m: "가정 폭(m)",
  image_credit: "그림 출처", source_url: "자료 주소",
};

/** 제안 칸의 값을 한 줄 글로. 링크는 "이름표 (주소)", 숨김은 예/아니오 */
export function showValue(value: unknown): string {
  if (value === null || value === undefined || value === "") return "(없음)";
  if (typeof value === "boolean") return value ? "숨김" : "보임";
  if (typeof value === "object" && "href" in value && "label" in value) {
    const link = value as NowLink;
    return `${link.label} (${link.href})`;
  }
  return String(value);
}

export const AI_LABELS: Record<AiAction["op"], string> = {
  create_now: "소식 카드 추가",
  update_now: "소식 카드 고치기",
  update_vessel: "배 정보 고치기",
};

// ---------- 변경 기록 (GET /admin/log) ----------

/** 관리자 변경 기록 한 줄: 언제 · 어디서 · 무엇을 */
export type AdminLogItem = { id: number; at: string; action: "create" | "update"; target: "vessel" | "now"; target_id: number; summary: string; who: string };

/** 기록의 종류를 사람이 읽는 말로: "소식 카드 추가", "배 고침" */
export function logKind(item: Pick<AdminLogItem, "action" | "target">): string {
  return `${item.target === "vessel" ? "배" : "소식 카드"} ${item.action === "create" ? "추가" : "고침"}`;
}

/** 기록 시각을 한국 시간으로: "2026-12-07T07:40:00+00:00" → "12. 7. 16:40". 모양이 틀리면 받은 글 그대로 */
export function logTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }).format(d);
}

