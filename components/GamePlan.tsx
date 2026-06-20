"use client";

import type { CallPlan } from "@/lib/types";
import { personaColor } from "@/lib/types";
import { ObjectionCard } from "./ObjectionCard";

export function GamePlan({
  plan,
  personaName,
  buyerName,
  switchTo,
  usedOllama,
}: {
  plan: CallPlan;
  personaName: string;
  buyerName: string;
  switchTo?: string;
  usedOllama: boolean;
}) {
  const accent = personaColor(personaName);

  return (
    <div className="space-y-6">
      {/* coach badge + engine indicator */}
      <div className="flex flex-wrap items-center gap-3">
        <span
          className="rounded-full px-3 py-1 text-xs font-bold text-white"
          style={{ background: accent }}
        >
          {personaName}
        </span>
        <span className="text-xs pf-muted">vs</span>
        <span className="rounded-full border border-[var(--border)] px-3 py-1 text-xs font-semibold">
          {buyerName}
        </span>
        <span
          className={`ml-auto rounded-full px-2.5 py-1 text-[10px] font-semibold ${
            usedOllama
              ? "bg-emerald-100 text-emerald-700"
              : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
          }`}
        >
          {usedOllama ? "LLM: Ollama" : "Engine: deterministic"}
        </span>
      </div>

      {switchTo && (
        <div
          className="rounded-lg border-l-4 bg-amber-50 px-4 py-2 text-xs text-amber-900 dark:bg-amber-950/40 dark:text-amber-200"
          style={{ borderColor: accent }}
        >
          <span className="font-semibold">Switch coach hint:</span> if {buyerName}{" "}
          gets defensive or stalls, switch to{" "}
          <span className="font-semibold">{switchTo}</span>.
        </div>
      )}

      <Section title="Opening" accent={accent}>
        <p className="text-sm leading-relaxed">{plan.opening}</p>
      </Section>

      <Section title="Discovery Questions" accent={accent}>
        <ul className="space-y-1.5">
          {plan.discoveryQuestions.map((q, i) => (
            <li key={i} className="flex gap-2 text-sm">
              <span style={{ color: accent }} className="font-bold">
                {i + 1}.
              </span>
              <span>{q}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Pain Map" accent={accent}>
        <ul className="space-y-1.5">
          {plan.painMap.map((p, i) => (
            <li key={i} className="flex gap-2 text-sm">
              <span style={{ color: accent }}>&bull;</span>
              <span>{p}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Value Framing" accent={accent}>
        <p className="text-sm leading-relaxed">{plan.valueFraming}</p>
      </Section>

      <div>
        <h3 className="mb-3 text-sm font-bold uppercase tracking-wide" style={{ color: accent }}>
          Objection Cards
          <span className="ml-2 text-[11px] font-normal pf-muted">
            (tap a card to flip)
          </span>
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {plan.objectionResponses.map((o, i) => (
            <ObjectionCard key={i} item={o} accent={accent} />
          ))}
        </div>
      </div>

      <Section title="Call to Action" accent={accent}>
        <p className="text-sm leading-relaxed">{plan.cta}</p>
      </Section>

      <Section title="Recap" accent={accent}>
        <p className="text-sm leading-relaxed">{plan.recap}</p>
      </Section>
    </div>
  );
}

function Section({
  title,
  accent,
  children,
}: {
  title: string;
  accent: string;
  children: React.ReactNode;
}) {
  return (
    <div className="pf-card p-4">
      <h3
        className="mb-2 text-sm font-bold uppercase tracking-wide"
        style={{ color: accent }}
      >
        {title}
      </h3>
      {children}
    </div>
  );
}
