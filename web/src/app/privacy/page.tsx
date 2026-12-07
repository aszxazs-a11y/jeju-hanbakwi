"use client";

// 개인정보 처리방침 전문 + 챗봇 동의 상태 보기 · 철회.
// 글은 lib/privacy.ts 한 곳에 있고, 앱의 챗봇 창 ⓘ → '전문 보기'도 이 페이지를 엽니다.
import Link from "next/link";
import { useConsent } from "@/hooks/useConsent";
import { CONSENT_ITEMS, CONSENT_VERSION, POLICY_SECTIONS } from "@/lib/privacy";

export default function PrivacyPage() {
  const { agreed, agreedAt, withdraw } = useConsent();

  return (
    <article className="mx-auto max-w-3xl text-ink">
      <p className="font-mono text-[11px] tracking-[0.14em] text-secondary">PRIVACY · 시행 {CONSENT_VERSION}</p>
      <h1 className="mt-2 text-2xl font-extrabold md:text-3xl">개인정보 처리방침</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        학습용 서비스 &lsquo;트윈쉽스 제주 선박 3D 쇼룸&rsquo;는 회원 가입 없이 쓰며, 개인정보가 오가는 곳은 챗봇(배 설계 도우미)뿐입니다.
      </p>

      <section className="mt-6">
        <h2 className="text-lg font-bold">챗봇 개인정보 수집 · 이용 동의서</h2>
        <dl className="mt-3 divide-y divide-line rounded-card border border-line bg-surface">
          {CONSENT_ITEMS.map((item) => (
            <div key={item.label} className="grid grid-cols-[6.5rem_1fr] gap-3 px-4 py-3 text-sm leading-relaxed">
              <dt className="font-semibold text-secondary">{item.label}</dt>
              <dd>{item.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {POLICY_SECTIONS.map((sec) => (
        <section key={sec.title} className="mt-6">
          <h2 className="text-base font-bold">{sec.title}</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed">
            {sec.body.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </section>
      ))}

      <section className="mt-8 rounded-card border border-line bg-surface p-4 text-sm" aria-live="polite">
        <h2 className="font-bold">이 기기의 챗봇 동의</h2>
        {agreed ? (
          <>
            <p className="mt-1 text-muted">{agreedAt ? `${new Date(agreedAt).toLocaleString("ko-KR")} 에 동의했어요.` : "동의했어요."}</p>
            <button
              type="button"
              onClick={withdraw}
              className="mt-3 rounded-pill border border-primary-dark px-4 py-2 text-xs font-bold text-primary-dark hover:bg-primary/10"
            >
              동의 철회
            </button>
          </>
        ) : (
          <p className="mt-1 text-muted">동의하지 않았어요. 챗봇을 열면 동의 창이 먼저 떠요.</p>
        )}
      </section>

      <p className="mt-6 text-sm">
        <Link href="/" className="font-semibold text-secondary underline underline-offset-2">
          쇼룸으로 돌아가기
        </Link>
      </p>
    </article>
  );
}
