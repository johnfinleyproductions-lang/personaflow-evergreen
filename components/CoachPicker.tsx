"use client";

import { PersonaCard, type PersonaLite } from "./PersonaCard";

export function CoachPicker({
  personas,
  selectedId,
  onSelect,
}: {
  personas: PersonaLite[];
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  const selected = personas.find((p) => p.id === selectedId);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold uppercase tracking-wide pf-muted">
          Pick Your Coach
        </h2>
        {selected && (
          <span className="text-[11px] pf-muted">
            Stuck? Switch to{" "}
            <span className="font-semibold">{selected.switchTo}</span>
          </span>
        )}
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {personas.map((p) => (
          <PersonaCard
            key={p.id}
            persona={p}
            selected={p.id === selectedId}
            onSelect={onSelect}
          />
        ))}
      </div>
    </div>
  );
}
