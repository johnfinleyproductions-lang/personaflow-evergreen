import type { PrismaClient } from "@prisma/client";
import type { Scorecard } from "./types";
import * as ollama from "./ollama";

export interface ReviewInput {
  transcript: string;
  scriptVariantId?: string;
  coachPersona?: string;
}

// Deterministic heuristic scorer across 6 dimensions, each 0-10.
interface Dim {
  key: keyof Pick<
    Scorecard,
    | "scoreOpening"
    | "scoreAgenda"
    | "scoreDiscovery"
    | "scorePitch"
    | "scoreObjections"
    | "scoreClose"
  >;
  label: string;
}

const DIMS: Dim[] = [
  { key: "scoreOpening", label: "Opening & rapport" },
  { key: "scoreAgenda", label: "Agenda setting" },
  { key: "scoreDiscovery", label: "Discovery" },
  { key: "scorePitch", label: "Pitch / value" },
  { key: "scoreObjections", label: "Objection handling" },
  { key: "scoreClose", label: "Close / next step" },
];

function countMatches(text: string, patterns: RegExp[]): number {
  let n = 0;
  for (const p of patterns) {
    const m = text.match(p);
    if (m) n += m.length;
  }
  return n;
}

function clamp(n: number): number {
  return Math.max(0, Math.min(10, Math.round(n)));
}

export function scoreTranscript(transcript: string): Scorecard {
  const t = transcript.toLowerCase();
  const questionCount = (transcript.match(/\?/g) ?? []).length;

  const scoreOpening = clamp(
    2 +
      countMatches(t, [
        /\b(hi|hey|hello|thanks for|thank you|great to|good to|how are you|how's your)\b/g,
        /\b(appreciate|glad|nice to meet|how's it going)\b/g,
      ]) *
        2.2
  );

  const scoreAgenda = clamp(
    1 +
      countMatches(t, [
        /\b(here's how this(?:'ll| will)? go|agenda|what i'd like to do|plan for (?:our|this) (?:call|time)|by the end of)\b/g,
        /\b(first.*then|a few questions|cover (?:a|three|two))\b/g,
      ]) *
        3
  );

  const scoreDiscovery = clamp(
    questionCount * 1.4 +
      countMatches(t, [
        /\b(tell me|walk me through|what's|how do you|why|what would|where|when did|biggest challenge|pain|goal)\b/g,
      ]) *
        0.8
  );

  const scorePitch = clamp(
    1 +
      countMatches(t, [
        /\b(offer|solution|product|results|roi|value|benefit|outcome|we help|what you get|deliver)\b/g,
        /\b(case study|example|other clients|typically see)\b/g,
      ]) *
        1.6
  );

  const objectionMarkers = countMatches(t, [
    /\b(too expensive|can't afford|not sure|think about it|need to|worried|concern|but |skeptic|risk|guarantee)\b/g,
  ]);
  const rebuttalMarkers = countMatches(t, [
    /\b(i (?:understand|hear|get)|fair|totally|let's|the way i see|compare|what if|here's why|de-risk)\b/g,
  ]);
  const scoreObjections = clamp(
    1 + Math.min(objectionMarkers, rebuttalMarkers) * 2.2 + rebuttalMarkers * 0.6
  );

  const scoreClose = clamp(
    1 +
      countMatches(t, [
        /\b(next step|let's (?:lock|book|schedule|set up)|move forward|get started|sign|calendar|follow up|does (?:tuesday|thursday|monday|friday|next week)|sound good|ready to)\b/g,
      ]) *
        2.4
  );

  const totalScore =
    scoreOpening +
    scoreAgenda +
    scoreDiscovery +
    scorePitch +
    scoreObjections +
    scoreClose;

  const dimValues: Record<string, number> = {
    scoreOpening,
    scoreAgenda,
    scoreDiscovery,
    scorePitch,
    scoreObjections,
    scoreClose,
  };

  const strengths: string[] = [];
  const improvements: string[] = [];
  for (const d of DIMS) {
    const v = dimValues[d.key];
    if (v >= 7) strengths.push(`${d.label} was strong (${v}/10).`);
    else if (v <= 4) improvements.push(`${d.label} needs work (${v}/10).`);
  }
  if (strengths.length === 0)
    strengths.push("Solid, even effort across the call — no glaring weak spots.");
  if (improvements.length === 0)
    improvements.push("Tighten the strongest moments into a repeatable framework.");

  // Targeted coaching tips
  if (scoreDiscovery <= 4)
    improvements.push("Ask more open questions before pitching — aim for 5+ before any solution talk.");
  if (scoreClose <= 4)
    improvements.push("Always end with a concrete, time-bound next step.");
  if (scoreAgenda <= 3)
    improvements.push("Set an agenda up front so the prospect knows where the call is going.");

  return {
    scoreOpening,
    scoreAgenda,
    scoreDiscovery,
    scorePitch,
    scoreObjections,
    scoreClose,
    totalScore,
    strengths,
    improvements,
  };
}

/**
 * Score a transcript and persist a SalesReview. Deterministic by default;
 * opportunistically refines strengths/improvements via Ollama if reachable.
 * Never throws on the LLM path.
 */
export async function reviewTranscript(
  prisma: PrismaClient,
  input: ReviewInput
): Promise<{ card: Scorecard; reviewId: string; usedOllama: boolean }> {
  const card = scoreTranscript(input.transcript);
  let usedOllama = false;

  const model = await ollama.detectModel();
  if (model) {
    const prompt = `You are a sales coach. Given this call transcript, return STRICT JSON {"strengths":["..."],"improvements":["..."]} with 2-3 items each. No other text.\n\nTRANSCRIPT:\n${input.transcript.slice(
      0,
      4000
    )}`;
    const raw = await ollama.chat(prompt, model);
    if (raw) {
      const refined = safeParseFeedback(raw);
      if (refined) {
        card.strengths = refined.strengths.length
          ? refined.strengths
          : card.strengths;
        card.improvements = refined.improvements.length
          ? refined.improvements
          : card.improvements;
        usedOllama = true;
      }
    }
  }

  const review = await prisma.salesReview.create({
    data: {
      scriptVariantId: input.scriptVariantId ?? null,
      transcriptText: input.transcript,
      scoreOpening: card.scoreOpening,
      scoreAgenda: card.scoreAgenda,
      scoreDiscovery: card.scoreDiscovery,
      scorePitch: card.scorePitch,
      scoreObjections: card.scoreObjections,
      scoreClose: card.scoreClose,
      totalScore: card.totalScore,
      strengths: JSON.stringify(card.strengths),
      improvements: JSON.stringify(card.improvements),
      coachPersona: input.coachPersona ?? null,
    },
  });

  return { card, reviewId: review.id, usedOllama };
}

function safeParseFeedback(
  raw: string
): { strengths: string[]; improvements: string[] } | null {
  const cleaned = raw.replace(/```json|```/g, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    const obj = JSON.parse(cleaned.slice(start, end + 1));
    const toArr = (v: unknown) =>
      Array.isArray(v) ? v.map((x) => String(x)).filter(Boolean) : [];
    return {
      strengths: toArr(obj.strengths),
      improvements: toArr(obj.improvements),
    };
  } catch {
    return null;
  }
}
