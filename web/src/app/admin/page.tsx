"use client";

// 관리자 화면(/admin): 넘겨받은 사람이 개발자 없이 홈 소식 카드와 배 정보를 고칩니다.
// 순서: 암호 확인 → AI 에게 시키기 → 탭(소식 카드 · 배). 사용법은 docs/admin-guide.md.
// 화면은 서버(/admin/...)만 부릅니다. 암호가 틀리면 서버가 403 으로 막습니다.
import { LogOut } from "lucide-react";
import { useState } from "react";
import { AdminLogin } from "@/components/admin/AdminLogin";
import { AiAssistant } from "@/components/admin/AiAssistant";
import { NowAdmin } from "@/components/admin/NowAdmin";
import { LogAdmin } from "@/components/admin/LogAdmin";
import { VesselAdmin } from "@/components/admin/VesselAdmin";
import { btnOutline, eyebrow, headline } from "@/components/ui";
import { useAdminToken } from "@/hooks/useAdminToken";

const TABS = [
  { id: "now", label: "소식 카드" },
  { id: "vessels", label: "배" },
  { id: "log", label: "변경 기록" },
] as const;

export default function AdminPage() {
  const { token, save, clear } = useAdminToken();
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("now");
  const [version, setVersion] = useState(0); // AI 제안을 적용하면 1 씩 늘려 목록을 새로 받음

  if (!token) {
    return (
      <div className="py-10">
        <AdminLogin onEnter={save} />
      </div>
    );
  }

  return (
    <div className="grid gap-6 pb-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className={eyebrow}>ADMIN</p>
          <h1 className={`${headline} mt-3 text-3xl`}>관리자</h1>
          <p className="mt-2 text-sm text-muted">고친 내용은 바로 홈 · 앱에 보여요. 지우기 대신 숨기기를 써요(언제든 다시 보이게 할 수 있어요).</p>
        </div>
        <button type="button" className={btnOutline} onClick={clear}>
          <LogOut size={16} aria-hidden="true" /> 나가기
        </button>
      </div>

      <AiAssistant token={token} onApplied={() => setVersion((n) => n + 1)} />

      <div>
        <div role="tablist" aria-label="고칠 것" className="flex gap-1 border-b border-line">
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              type="button"
              id={`tab-${t.id}`}
              aria-selected={tab === t.id}
              aria-controls={`panel-${t.id}`}
              onClick={() => setTab(t.id)}
              className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors ${
                tab === t.id ? "border-secondary text-ink" : "border-transparent text-muted hover:text-ink"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="pt-5">
          {tab === "now" ? <NowAdmin token={token} version={version} /> : tab === "vessels" ? <VesselAdmin token={token} version={version} /> : <LogAdmin token={token} version={version} />}
        </div>
      </div>
    </div>
  );
}
