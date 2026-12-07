// 관리자 입력 검사와 '바뀐 칸만 보내기' (서버 schemas.py 와 같은 규칙)
import { describe, expect, it } from "vitest";
import {
  josa, nowChanges, nowDraft, nowPayload, showValue, validateNow, validateVessel, vesselChanges, vesselDraft,
  type AdminNowItem,
} from "./adminForms";
import type { AdminVessel } from "./types";

const card: AdminNowItem = {
  id: 3, year: "2025", tag: "AI R&D", title: "사진을 3D 로", body: "설명이에요.",
  link: { href: "https://www.twinships.co.kr/#a", kind: "official", label: "공식 홈페이지" },
  video: { href: "https://www.youtube.com/watch?v=x", kind: "video", label: "영상" },
  hidden: false, updated_at: null,
};

const vessel: AdminVessel = {
  id: 1, slug: "haenyeo_support", name: "해녀작업지원선", role: "하는 일", why: "까닭",
  assumed_length_m: 12, assumed_beam_m: 4, image_url: null, image_credit: "직접 그림",
  source_url: "https://www.twinships.co.kr/", model_url: null, hidden: false, updated_at: null,
};

describe("소식 카드 폼", () => {
  it("빈 제목 · 틀린 연도 · https 아닌 주소에는 칸마다 안내가 나온다", () => {
    const errors = validateNow({ ...nowDraft(card), title: "   ", year: "1999", linkHref: "http://a.b" });
    expect(Object.keys(errors).sort()).toEqual(["linkHref", "title", "year"]);
    expect(errors.title).toContain("적어 주세요");
  });

  it("너무 긴 글에는 몇 자인지 알려 준다", () => {
    expect(validateNow({ ...nowDraft(card), title: "가".repeat(41) }).title).toContain("41자");
  });

  it("영상은 둘 다 비우거나 주소까지 넣어야 한다", () => {
    expect(validateNow({ ...nowDraft(card), videoHref: "", videoLabel: "" })).toEqual({});
    expect(validateNow({ ...nowDraft(card), videoHref: "", videoLabel: "영상" }).videoHref).toBeTruthy();
  });

  it("새 카드의 기본값은 올해 · 기사 · https://", () => {
    const d = nowDraft();
    expect(d.year).toBe(String(new Date().getFullYear()));
    expect(d.linkKind).toBe("news");
    expect(d.linkHref).toBe("https://");
  });

  it("보낼 값은 앞뒤 빈칸을 지우고 영상이 없으면 null", () => {
    const payload = nowPayload({ ...nowDraft(card), title: "  새 제목 ", videoHref: " " });
    expect(payload.title).toBe("새 제목");
    expect(payload.video).toBeNull();
  });

  it("고치기는 바뀐 칸만 보낸다 (영상을 지우면 video: null)", () => {
    expect(nowChanges(card, nowDraft(card))).toEqual({});
    expect(nowChanges(card, { ...nowDraft(card), title: "새 제목", videoHref: "", videoLabel: "" })).toEqual({
      title: "새 제목",
      video: null,
    });
  });
});

describe("배 폼", () => {
  it("치수는 정해진 범위 안의 숫자만", () => {
    const errors = validateVessel({ ...vesselDraft(vessel), length: "500", beam: "넓게" });
    expect(Object.keys(errors).sort()).toEqual(["beam", "length"]);
  });

  it("바뀐 칸만, 숫자는 숫자로, 비운 출처는 null 로 보낸다", () => {
    expect(vesselChanges(vessel, vesselDraft(vessel))).toEqual({});
    expect(vesselChanges(vessel, { ...vesselDraft(vessel), length: "13.5", imageCredit: " " })).toEqual({
      assumed_length_m: 13.5,
      image_credit: null,
    });
  });
});

describe("조사 고르기", () => {
  it("받침에 맞춰 을/를 · 은/는", () => {
    expect(josa("제목", "을", "를")).toBe("제목을");
    expect(josa("링크 이름표", "을", "를")).toBe("링크 이름표를");
    expect(josa("가정 길이(m)", "은", "는")).toBe("가정 길이(m)은(는)");
  });
});

describe("AI 제안 보여 주기", () => {
  it("값을 한 줄 글로", () => {
    expect(showValue(null)).toBe("(없음)");
    expect(showValue(true)).toBe("숨김");
    expect(showValue({ href: "https://a.b", kind: "news", label: "기사" })).toBe("기사 (https://a.b)");
    expect(showValue(12)).toBe("12");
  });
});

describe("변경 기록 글자", () => {
  it("종류를 사람이 읽는 말로", async () => {
    const { logKind } = await import("./adminForms");
    expect(logKind({ action: "create", target: "now" })).toBe("소식 카드 추가");
    expect(logKind({ action: "update", target: "vessel" })).toBe("배 고침");
  });

  it("시각은 한국 시간으로, 틀린 값은 그대로", async () => {
    const { logTime } = await import("./adminForms");
    expect(logTime("2026-12-07T07:40:00+00:00")).toMatch(/12\. 7\. 16:40/);
    expect(logTime("모름")).toBe("모름");
  });
});

