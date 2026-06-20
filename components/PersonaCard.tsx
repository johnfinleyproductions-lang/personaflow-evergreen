"use client";

import { parseArr, personaColor } from "@/lib/types";

export interface PersonaLite {
  id: string;
  name: string;
  description: string;
  toneRules: string;
  signaturePhrases: string;
  bestFor: string;
  switchTo: string;
}

export function PersonaCard({
  persona,
  selected,
  onSelect,
}: {
  persona: PersonaLite;
  selected?: boolean;
  onSelect?: (id: string) => void;
}) {
  const color = personaColor(persona.name);
  const phrases = parseArr(persona.signaturePhrases);
  const clickable = Boolean(onSelect);

  return (
    <button
      type="button"
      onClick={onSelect ? () => onSelect(persona.id) : undefined}
      aria-pressed={selected}
      className={`pf-card group relative w-full overflow-hidden p-4 text-left transition-all ${
        clickable ? "cursor-pointer hover:-translate-y-0.5 hover:shadow-md" : "cursor-default"
      } ${selected ? "ring-2 ring-offset-2 ring-offset-[var(--background)]" : ""}`}
      style={selected ? ({ "--tw-ring-color": color } as React.CSSProperties) : undefined}
    >
      <span
        className="absolute left-0 top-0 h-full w-1.5"
        style={{ background: color }}
      />
      <div className="flex items-start justify-between gap-2 pl-2">
        <h3 className="text-sm font-semibold">{persona.name}</h3>
        {selected && (
          <span
            className="rounded-full px-2 py-0.5 text-[10px] font-bold text-white"
            style={{ background: color }}
          >
            ACTIVE
          </span>
        )}
      </div>
      <p className="mt-1 pl-2 text-xs pf-muted">{persona.description}</p>
      {phrases[0] && (
        <p
          className="mt-2 pl-2 text-xs font-medium italic"
          style={{ color }}
        >
          &ldquo;{phrases[0]}&rdquo;
        </p>
      )}
      <p className="mt-2 pl-2 text-[11px] pf-muted">
        <span className="font-semibold">Best for:</span> {persona.bestFor}
      </p>
    </button>
  );
}
