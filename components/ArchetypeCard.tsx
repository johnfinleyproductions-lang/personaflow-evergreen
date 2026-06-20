export interface ArchetypeLite {
  id: string;
  name: string;
  traits: string;
  buyingTrigger: string;
  recommendedPersona: string;
  objectionStyle: string;
}

export function ArchetypeCard({ archetype }: { archetype: ArchetypeLite }) {
  return (
    <div className="pf-card p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">{archetype.name}</h3>
        <span className="rounded-full border border-[var(--border)] px-2 py-0.5 text-[10px] pf-muted">
          {archetype.recommendedPersona}
        </span>
      </div>
      <dl className="mt-3 space-y-2 text-xs">
        <Row label="Traits" value={archetype.traits} />
        <Row label="Buying trigger" value={archetype.buyingTrigger} />
        <Row label="Objection style" value={archetype.objectionStyle} />
      </dl>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="font-semibold pf-muted">{label}</dt>
      <dd className="mt-0.5">{value}</dd>
    </div>
  );
}
