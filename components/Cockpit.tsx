"use client";

import { useState } from "react";
import type { CallPlan } from "@/lib/types";
import { DealIntakeForm, type DealForm, type ScriptLite } from "./DealIntakeForm";
import { CoachPicker } from "./CoachPicker";
import { GamePlan } from "./GamePlan";
import type { PersonaLite } from "./PersonaCard";
import type { ArchetypeLite } from "./ArchetypeCard";

interface Result {
  plan: CallPlan;
  usedOllama: boolean;
  personaName: string;
  buyerName: string;
  switchTo?: string;
}

export function Cockpit({
  personas,
  archetypes,
  scripts,
}: {
  personas: PersonaLite[];
  archetypes: ArchetypeLite[];
  scripts: ScriptLite[];
}) {
  const [form, setForm] = useState<DealForm>({
    whatYouSell: "",
    price: "",
    buyerArchetypeId: archetypes[0]?.id ?? "",
    pain: "",
    leadSource: "",
    biggestObjection: "",
    baseScriptId: scripts[0]?.id ?? "",
  });
  const [personaId, setPersonaId] = useState(personas[0]?.id ?? "");
  const [result, setResult] = useState<Result | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ready =
    form.whatYouSell &&
    form.price &&
    form.pain &&
    form.leadSource &&
    form.biggestObjection &&
    form.buyerArchetypeId &&
    form.baseScriptId &&
    personaId;

  async function generate() {
    setError(null);
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          baseScriptId: form.baseScriptId,
          personaId,
          buyerArchetypeId: form.buyerArchetypeId,
          deal: {
            whatYouSell: form.whatYouSell,
            price: form.price,
            pain: form.pain,
            leadSource: form.leadSource,
            biggestObjection: form.biggestObjection,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Generation failed");
        return;
      }
      setResult({
        plan: data.plan,
        usedOllama: data.usedOllama,
        personaName: data.persona.name,
        buyerName: data.buyer.name,
        switchTo: data.persona.switchTo,
      });
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  }

  if (result) {
    return (
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold">Your Game Plan</h1>
          <button
            type="button"
            onClick={() => setResult(null)}
            className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm font-medium transition hover:bg-black/5 dark:hover:bg-white/5"
          >
            &larr; New plan
          </button>
        </div>
        <GamePlan
          plan={result.plan}
          personaName={result.personaName}
          buyerName={result.buyerName}
          switchTo={result.switchTo}
          usedOllama={result.usedOllama}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Persona Flow Cockpit</h1>
        <p className="mt-1 text-sm pf-muted">
          Pick who you&apos;re selling to, choose a coaching style, give the deal
          context, and flow it into a tailored call plan.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <DealIntakeForm
          value={form}
          onChange={setForm}
          archetypes={archetypes}
          scripts={scripts}
        />
        <CoachPicker
          personas={personas}
          selectedId={personaId}
          onSelect={setPersonaId}
        />
      </div>

      {error && (
        <p className="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </p>
      )}

      <button
        type="button"
        onClick={generate}
        disabled={!ready || loading}
        className="w-full rounded-xl bg-gradient-to-r from-indigo-600 to-fuchsia-600 px-6 py-3.5 text-base font-bold text-white shadow-lg transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? "Flowing the script..." : "Generate Game Plan"}
      </button>
      {!ready && (
        <p className="text-center text-xs pf-muted">
          Fill in every field and pick a coach to generate.
        </p>
      )}
    </div>
  );
}
