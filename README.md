# Persona Flow

An AI sales-coach demo. Pick **who** you're selling to (buyer archetype) and **which** coaching
style (coach persona), give the deal context, and Persona Flow "flows" a base script through that
coach + buyer to produce a tailored **call plan**, flippable **objection cards**, and a post-call
**scorecard**.

Stack: Next.js 16 (App Router) + React 19 + TypeScript + Tailwind v4 + Prisma 7 (better-sqlite3
adapter) + zod. Runs on **port 3010**.

## Quickstart

```bash
pnpm install
pnpm prisma generate
pnpm prisma db push     # creates data/personaflow.db
pnpm seed               # idempotent; reads the ACQ Closer Handbook JSONL if present
pnpm dev                # http://localhost:3010
```

Or in one shot after install + generate: `pnpm setup` (db push + seed).

Production build check: `pnpm build` then `pnpm start` (also port 3010).

## How generation works

`lib/generate.ts` composes a `CallPlan` (opening, discovery questions, pain map, value framing,
likely objections, objection responses, CTA, recap) from the chosen persona, buyer archetype, deal
context, and knowledge chunks retrieved by keyword overlap (`lib/knowledge.ts`).

- **Primary path:** if Ollama is reachable (`GET /api/tags`, 1.5s timeout), it writes the plan as
  strict JSON. Parse failure falls back automatically.
- **Fallback (default):** a deterministic template composer builds every section from the seeded
  fields + retrieved chunks. **The demo works fully with Ollama OFF** (`usedOllama: false`).

`lib/ollama.ts` swallows all errors and returns `null` on any failure, so Ollama is purely optional.

## Scorecard

`lib/review.ts` scores a pasted transcript across 6 dimensions (opening, agenda, discovery, pitch,
objections, close) 0-10 via keyword/section heuristics, sums the total, and derives strengths +
improvements. Persisted to `SalesReview`. Optionally refined by Ollama if up.

## Seed data

- 6 coach personas (sales archetypes), 8 buyer archetypes, 3 base scripts.
- Knowledge: reads `/tmp/acq_seed/shards/ACQ_Closer_Handbook/.../*.jsonl` if present. Since `section`
  is always null, topic is inferred from text keywords; TOC/short rows are filtered out; the ~60
  most keyword-rich chunks are imported (`source = "ACQ Closer Handbook"`). If the file is absent, 15
  curated chunks are used instead. Seed is idempotent (upserts + delete-by-source).

## Screens

- `/` — cockpit: deal intake + coach picker + Generate Game Plan -> call plan with flip cards.
- `/review` — paste transcript -> scorecard.
- `/library` — browse seeded coach personas + buyer archetypes (server-rendered).
