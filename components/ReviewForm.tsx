"use client";

import { useState } from "react";
import type { Scorecard as ScorecardType } from "@/lib/types";
import { Scorecard } from "./Scorecard";

const SAMPLE = `Rep: Hey Dana, thanks so much for hopping on - how's your week going?
Dana: Busy, honestly. We're drowning in missed follow-ups.
Rep: I hear you. Here's how this'll go: I'll ask a few questions, then if it makes sense I'll show you how we'd fix it. Sound good?
Rep: So walk me through what happens when a lead comes in today? How many slip through? When did that start costing you real money?
Dana: Probably 10 a week. It's been building for months.
Rep: Got it. Our system auto-routes and reminds so nothing slips - clients typically recover 8 of those 10. The investment is $12k a year.
Dana: That feels expensive.
Rep: Totally fair to weigh that. Compared to losing 10 deals a week, $12k is the cheap option. If price weren't the issue, would you move forward?
Dana: Probably, yeah.
Rep: Great - let's lock a 30-minute setup call. Does Tuesday or Thursday work better?`;

export function ReviewForm({
  personaNames,
}: {
  personaNames: string[];
}) {
  const [transcript, setTranscript] = useState("");
  const [coachPersona, setCoachPersona] = useState("");
  const [card, setCard] = useState<ScorecardType | null>(null);
  const [usedOllama, setUsedOllama] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setError(null);
    setLoading(true);
    setCard(null);
    try {
      const res = await fetch("/api/review", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          transcript,
          coachPersona: coachPersona || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to score transcript");
        return;
      }
      setCard(data.card);
      setUsedOllama(Boolean(data.usedOllama));
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <div className="pf-card space-y-3 p-5">
        <h2 className="text-sm font-bold uppercase tracking-wide pf-muted">
          Paste Call Transcript
        </h2>
        <textarea
          className="min-h-[280px] w-full resize-y rounded-lg border border-[var(--border)] bg-[var(--background)] p-3 font-mono text-xs outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-200 dark:focus:ring-indigo-900"
          placeholder="Paste the full call transcript here..."
          value={transcript}
          onChange={(e) => setTranscript(e.target.value)}
        />
        <div className="flex flex-wrap items-center gap-3">
          <select
            className="rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm outline-none"
            value={coachPersona}
            onChange={(e) => setCoachPersona(e.target.value)}
          >
            <option value="">Coach lens (optional)</option>
            {personaNames.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setTranscript(SAMPLE)}
            className="text-xs font-medium text-indigo-600 hover:underline"
          >
            Load sample
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={loading || transcript.trim().length < 20}
            className="ml-auto rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Scoring..." : "Score Call"}
          </button>
        </div>
        {error && <p className="text-xs text-red-600">{error}</p>}
      </div>

      <div>
        {card ? (
          <>
            <Scorecard card={card} />
            <p className="mt-3 text-[11px] pf-muted">
              {usedOllama ? "Refined with Ollama" : "Deterministic heuristic"} -
              saved to SalesReview.
            </p>
          </>
        ) : (
          <div className="pf-card flex h-full min-h-[280px] items-center justify-center p-8 text-center text-sm pf-muted">
            Paste a transcript (or load the sample) and score it to see the
            6-dimension breakdown.
          </div>
        )}
      </div>
    </div>
  );
}
