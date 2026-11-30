import { FLOW_STEPS } from "@/lib/brand";

// 가게 하나가 거치는 다섯 단계. 휴대폰 폭에서는 가로로 밀어 봅니다.
export default function FlowSteps() {
  return (
    <ol className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1">
      {FLOW_STEPS.map((step, i) => (
        <li
          key={step.title}
          className="flex w-44 shrink-0 flex-col gap-1 rounded-card border border-line bg-surface p-4"
        >
          <span
            className={`flex h-7 w-7 items-center justify-center rounded-pill text-sm font-bold ${
              i === 0 ? "bg-primary text-white" : "bg-sand text-ink"
            }`}
          >
            {i + 1}
          </span>
          <span className="mt-1 font-semibold text-ink">{step.title}</span>
          <span className="text-sm text-muted">{step.detail}</span>
        </li>
      ))}
    </ol>
  );
}
