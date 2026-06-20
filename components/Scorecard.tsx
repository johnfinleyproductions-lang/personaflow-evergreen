"use client";

import type { Scorecard as ScorecardType } from "@/lib/types";

const BARS: { key: keyof ScorecardType; label: string }[] = [
  { key: "scoreOpening", label: "Opening & rapport" },
  { key: "scoreAgenda", label: "Agenda setting" },
  { key: "scoreDiscovery", label: "Discovery" },
  { key: "scorePitch", label: "Pitch / value" },
  { key: "scoreObjections", label: "Objection handling" },
  { key: "scoreClose", label: "Close / next step" },
];

function barColor(v: number): string {
  if (v >= 7) return "#16a34a";
  if (v >= 5) return "#ca8a04";
  return "#dc2626";
}

export function Scorecard({ card }: { card: ScorecardType }) {
  const pct = Math.round((card.totalScore / 60) * 100);

  return (
    <div className="space-y-5">
      <div className="pf-card flex items-center justify-between p-4">
        <div>
          <p className="text-xs uppercase tracking-wide pf-muted">Total score</p>
          <p className="text-3xl font-bold">
            {card.totalScore}
            <span className="text-lg pf-muted">/60</span>
          </p>
        </div>
        <div
          className="flex h-16 w-16 items-center justify-center rounded-full text-sm font-bold text-white"
          style={{ background: barColor(card.totalScore / 6) }}
        >
          {pct}%
        </div>
      </div>

      <div className="pf-card space-y-3 p-4">
        {BARS.map(({ key, label }) => {
          const v = card[key] as number;
          return (
            <div key={key}>
              <div className="mb-1 flex justify-between text-xs">
                <span className="font-medium">{label}</span>
                <span className="pf-muted">{v}/10</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/5 dark:bg-white/10">
                <div
                  className="h-full rounded-full transition-all"
                  style={{ width: `${v * 10}%`, background: barColor(v) }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <ListCard title="Strengths" items={card.strengths} color="#16a34a" />
        <ListCard title="Improvements" items={card.improvements} color="#dc2626" />
      </div>
    </div>
  );
}

function ListCard({
  title,
  items,
  color,
}: {
  title: string;
  items: string[];
  color: string;
}) {
  return (
    <div className="pf-card p-4">
      <h3 className="mb-2 text-sm font-bold" style={{ color }}>
        {title}
      </h3>
      <ul className="space-y-1.5">
        {items.map((it, i) => (
          <li key={i} className="flex gap-2 text-xs">
            <span style={{ color }}>&bull;</span>
            <span>{it}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
