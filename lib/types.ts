// Single source of truth shared by the engine, API routes, and UI.

export type ScriptType = "discovery" | "closing" | "followup";
export type Stage = "open" | "discovery" | "pitch" | "close";
export type Complexity = "low" | "med" | "high";

export interface DealContext {
  whatYouSell: string;
  price: string;
  buyerArchetypeId: string;
  pain: string;
  leadSource: string;
  biggestObjection: string;
}

export interface ObjectionResponse {
  objection: string;
  response: string;
  nextQuestion: string;
}

export interface CallPlan {
  opening: string;
  discoveryQuestions: string[];
  painMap: string[];
  valueFraming: string;
  likelyObjections: string[];
  objectionResponses: ObjectionResponse[];
  cta: string;
  recap: string;
}

export interface Scorecard {
  scoreOpening: number;
  scoreAgenda: number;
  scoreDiscovery: number;
  scorePitch: number;
  scoreObjections: number;
  scoreClose: number;
  totalScore: number;
  strengths: string[];
  improvements: string[];
}

// ---------------------------------------------------------------------------
// JSON-string round-trip helpers. SQLite has no array/json columns, so every
// array field is stored as a JSON.stringify'd string and parsed at every read.
// Centralizing these keeps the boundary consistent and crash-proof.
// ---------------------------------------------------------------------------

export function serializeArr(arr: unknown[]): string {
  return JSON.stringify(arr ?? []);
}

export function parseArr(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v.map((x) => String(x)) : [];
  } catch {
    return [];
  }
}

export function parseObjections(
  raw: string | null | undefined
): ObjectionResponse[] {
  if (!raw) return [];
  try {
    const v = JSON.parse(raw);
    if (!Array.isArray(v)) return [];
    return v
      .filter((o) => o && typeof o === "object")
      .map((o) => ({
        objection: String(o.objection ?? ""),
        response: String(o.response ?? ""),
        nextQuestion: String(o.nextQuestion ?? ""),
      }));
  } catch {
    return [];
  }
}

// Per-persona accent colors (hex) used by UI badges/cards. Keyed by name.
export const PERSONA_COLORS: Record<string, string> = {
  "The Value Builder": "#2563eb",
  "The Objection Breaker": "#dc2626",
  "The Consultant": "#0891b2",
  "The Challenger": "#7c3aed",
  "The Negotiator": "#ca8a04",
  "The Relationship Closer": "#16a34a",
};

export function personaColor(name: string): string {
  return PERSONA_COLORS[name] ?? "#475569";
}
