"use client";

import type { ArchetypeLite } from "./ArchetypeCard";

export interface DealForm {
  whatYouSell: string;
  price: string;
  buyerArchetypeId: string;
  pain: string;
  leadSource: string;
  biggestObjection: string;
  baseScriptId: string;
}

export interface ScriptLite {
  id: string;
  name: string;
  scriptType: string;
}

export function DealIntakeForm({
  value,
  onChange,
  archetypes,
  scripts,
}: {
  value: DealForm;
  onChange: (v: DealForm) => void;
  archetypes: ArchetypeLite[];
  scripts: ScriptLite[];
}) {
  const set = (patch: Partial<DealForm>) => onChange({ ...value, ...patch });

  return (
    <div className="pf-card space-y-4 p-5">
      <h2 className="text-sm font-bold uppercase tracking-wide pf-muted">
        Deal Intake
      </h2>

      <Field label="What you sell">
        <input
          className={inputCls}
          placeholder="e.g. CRM for home services"
          value={value.whatYouSell}
          onChange={(e) => set({ whatYouSell: e.target.value })}
        />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Price">
          <input
            className={inputCls}
            placeholder="$12k / year"
            value={value.price}
            onChange={(e) => set({ price: e.target.value })}
          />
        </Field>
        <Field label="Lead source">
          <input
            className={inputCls}
            placeholder="webinar, referral..."
            value={value.leadSource}
            onChange={(e) => set({ leadSource: e.target.value })}
          />
        </Field>
      </div>

      <Field label="Prospect type (buyer archetype)">
        <select
          className={inputCls}
          value={value.buyerArchetypeId}
          onChange={(e) => set({ buyerArchetypeId: e.target.value })}
        >
          <option value="">Select an archetype...</option>
          {archetypes.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Prospect pain">
        <textarea
          className={`${inputCls} min-h-[64px] resize-y`}
          placeholder="missed follow-ups are losing them deals"
          value={value.pain}
          onChange={(e) => set({ pain: e.target.value })}
        />
      </Field>

      <Field label="Biggest expected objection">
        <input
          className={inputCls}
          placeholder="too expensive"
          value={value.biggestObjection}
          onChange={(e) => set({ biggestObjection: e.target.value })}
        />
      </Field>

      <Field label="Base script">
        <select
          className={inputCls}
          value={value.baseScriptId}
          onChange={(e) => set({ baseScriptId: e.target.value })}
        >
          <option value="">Select a base script...</option>
          {scripts.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} ({s.scriptType})
            </option>
          ))}
        </select>
      </Field>
    </div>
  );
}

const inputCls =
  "w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-200 dark:focus:ring-indigo-900";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium pf-muted">{label}</span>
      {children}
    </label>
  );
}
