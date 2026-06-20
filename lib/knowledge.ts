import type { PrismaClient } from "@prisma/client";

export interface RetrievedChunk {
  id: string;
  content: string;
  topic: string | null;
  source: string;
  score: number;
}

const STOP = new Set([
  "the",
  "a",
  "an",
  "and",
  "or",
  "to",
  "of",
  "in",
  "on",
  "for",
  "with",
  "is",
  "it",
  "you",
  "your",
  "this",
  "that",
  "be",
  "are",
  "as",
  "at",
  "by",
  "if",
  "we",
  "they",
  "them",
  "their",
  "i",
  "me",
  "my",
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP.has(w));
}

/**
 * Pure DB + JS ranking, no network. Pulls KnowledgeChunk rows (optionally
 * filtered to the given topics) and scores them by keyword overlap against the
 * caller's query terms, returning the top N.
 */
export async function retrieveChunks(
  prisma: PrismaClient,
  opts: { topics?: string[]; query: string; limit?: number }
): Promise<RetrievedChunk[]> {
  const limit = opts.limit ?? 5;
  const where =
    opts.topics && opts.topics.length
      ? { topic: { in: opts.topics } }
      : undefined;

  const rows = await prisma.knowledgeChunk.findMany({ where, take: 400 });

  const queryTerms = new Set(tokenize(opts.query));

  const scored = rows.map((r) => {
    const terms = tokenize(r.content);
    let overlap = 0;
    for (const t of terms) if (queryTerms.has(t)) overlap++;
    // light length normalization so huge chunks don't dominate
    const score = overlap / Math.sqrt(Math.max(terms.length, 1));
    return {
      id: r.id,
      content: r.content,
      topic: r.topic,
      source: r.source,
      score,
    };
  });

  scored.sort((a, b) => b.score - a.score);

  const top = scored.filter((s) => s.score > 0).slice(0, limit);
  // Always return something useful even if nothing overlapped.
  if (top.length === 0) {
    return scored.slice(0, Math.min(limit, scored.length));
  }
  return top;
}

/** Trim a chunk to a short, demo-friendly snippet. */
export function snippet(content: string, maxLen = 260): string {
  const clean = content.replace(/\s+/g, " ").trim();
  if (clean.length <= maxLen) return clean;
  return clean.slice(0, maxLen).replace(/\s+\S*$/, "") + "...";
}
