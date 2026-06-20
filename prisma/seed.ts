import { PrismaClient } from "@prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { existsSync, readFileSync } from "node:fs";

const url = process.env.DATABASE_URL ?? "file:./data/personaflow.db";
const prisma = new PrismaClient({
  adapter: new PrismaBetterSqlite3({ url }),
});

// ---------------------------------------------------------------------------
// 1. COACH PERSONAS (sales archetypes only — no real people)
// ---------------------------------------------------------------------------
const PERSONAS = [
  {
    name: "The Value Builder",
    description:
      "Builds an irresistible value stack so price becomes an afterthought.",
    toneRules:
      "Stay warm and confident; quantify outcomes in dollars and time saved; always anchor price against the cost of inaction; never discount, add value instead.",
    signaturePhrases: [
      "Let's build the case together.",
      "Compared to the cost of doing nothing, this is the cheap option.",
      "Here's what that's actually worth to you.",
      "I'd rather add value than cut price.",
    ],
    bestFor: "Price-Sensitive Owner, Cautious First-Timer",
    switchTo: "The Negotiator",
  },
  {
    name: "The Objection Breaker",
    description:
      "Welcomes the hardest objections and dismantles them with calm, looping rebuttals.",
    toneRules:
      "Invite objections openly; acknowledge before answering; use the loop (isolate, reframe, confirm); stay unflappable and slightly amused by pushback.",
    signaturePhrases: [
      "Bring me your toughest question.",
      "If that weren't an issue, would you move forward?",
      "Let's isolate the real concern.",
      "Fair — and here's the other side of it.",
    ],
    bestFor: "Skeptical Analytical, Burned-Before Skeptic",
    switchTo: "The Consultant",
  },
  {
    name: "The Consultant",
    description:
      "Diagnoses before prescribing; earns trust by asking better questions than anyone else.",
    toneRules:
      "Lead with curiosity; never pitch before diagnosing; mirror the prospect's language; recommend honestly even if it means no sale today.",
    signaturePhrases: [
      "Let's treat this like a working session.",
      "Before I recommend anything, help me understand the problem.",
      "What does good look like for you?",
      "I'll tell you straight if we're not a fit.",
    ],
    bestFor: "Time-Poor Executive, Consensus Buyer",
    switchTo: "The Challenger",
  },
  {
    name: "The Challenger",
    description:
      "Leads with a contrarian insight that reframes the prospect's status quo as costly.",
    toneRules:
      "Open with a provocative, data-backed insight; challenge assumptions assertively but never arrogantly; teach something new; create constructive tension.",
    signaturePhrases: [
      "Can I push back on that for a second?",
      "Most people in your seat get this wrong.",
      "The status quo is costing you more than you think.",
      "Here's what the top performers do differently.",
    ],
    bestFor: "Status-Driven Founder, Time-Poor Executive",
    switchTo: "The Consultant",
  },
  {
    name: "The Negotiator",
    description:
      "Finds the deal that works for both sides without eroding value or urgency.",
    toneRules:
      "Trade, never give; every concession asks for something in return; protect price by adjusting scope; keep momentum toward a signed agreement.",
    signaturePhrases: [
      "Let's find a deal that works for both of us.",
      "I can do that — if we can do this.",
      "What would make this an easy yes today?",
      "Let's trade, not discount.",
    ],
    bestFor: "Price-Sensitive Owner, Status-Driven Founder",
    switchTo: "The Value Builder",
  },
  {
    name: "The Relationship Closer",
    description:
      "Closes through genuine rapport and long-game trust rather than pressure.",
    toneRules:
      "Lead with warmth and real curiosity about the person; go slow to go fast; remove pressure; make the prospect feel safe to say yes or no.",
    signaturePhrases: [
      "How's your week actually going?",
      "No pressure either way — I want the right call for you.",
      "I'm in this for the long game with you.",
      "Let's make sure this feels right before we move.",
    ],
    bestFor: "Cautious First-Timer, Burned-Before Skeptic",
    switchTo: "The Objection Breaker",
  },
];

// ---------------------------------------------------------------------------
// 2. BUYER ARCHETYPES
// ---------------------------------------------------------------------------
const ARCHETYPES = [
  {
    name: "Price-Sensitive Owner",
    traits:
      "Runs a lean business, watches every dollar, asks about cost early and often.",
    buyingTrigger: "Clear ROI they can defend to themselves in under a minute.",
    recommendedPersona: "The Value Builder",
    objectionStyle:
      "Price and budget objections: 'too expensive', 'can't justify the cost', 'what's the cheapest option'.",
  },
  {
    name: "Skeptical Analytical",
    traits:
      "Data-driven, distrusts hype, wants proof, reads the fine print, slow to commit.",
    buyingTrigger: "Hard evidence and a clear, de-risked path to results.",
    recommendedPersona: "The Objection Breaker",
    objectionStyle:
      "Proof and risk objections: 'how do I know this works', 'where's the data', 'sounds too good to be true'.",
  },
  {
    name: "Time-Poor Executive",
    traits:
      "Senior, impatient, allergic to fluff, decides fast when value is obvious.",
    buyingTrigger: "A sharp insight that respects their time and shows upside fast.",
    recommendedPersona: "The Challenger",
    objectionStyle:
      "Timing and brevity objections: 'I don't have time', 'send me a summary', 'get to the point'.",
  },
  {
    name: "Consensus Buyer",
    traits:
      "Needs buy-in from a team or board; rarely the sole decision maker.",
    buyingTrigger: "Materials and confidence to sell it internally to others.",
    recommendedPersona: "The Consultant",
    objectionStyle:
      "Approval objections: 'I have to run this by the team', 'we decide together', 'let me check with my board'.",
  },
  {
    name: "Burned-Before Skeptic",
    traits:
      "Tried a similar solution and got burned; guarded, testing for red flags.",
    buyingTrigger: "Proof you understand what went wrong last time and won't repeat it.",
    recommendedPersona: "The Relationship Closer",
    objectionStyle:
      "Trust objections: 'we tried this before', 'got burned last time', 'how is this different'.",
  },
  {
    name: "Status-Driven Founder",
    traits:
      "Ambitious, image-conscious, wants to be associated with winners and the best.",
    buyingTrigger: "Being shown how top performers do it and how this elevates them.",
    recommendedPersona: "The Challenger",
    objectionStyle:
      "Status and skepticism objections: 'who else uses this', 'is this best-in-class', 'I'm not sure it's for someone at my level'.",
  },
  {
    name: "Cautious First-Timer",
    traits:
      "New to buying this kind of thing; nervous, asks lots of basic questions.",
    buyingTrigger: "Reassurance, hand-holding, and a low-risk first step.",
    recommendedPersona: "The Value Builder",
    objectionStyle:
      "Hesitation objections: 'I need to think about it', 'this is a big step', 'I'm not sure I'm ready'.",
  },
  {
    name: "Data-Driven Procurement",
    traits:
      "Professional buyer optimizing for terms; benchmarks every line item.",
    buyingTrigger: "Defensible terms, references, and a clean comparison.",
    recommendedPersona: "The Negotiator",
    objectionStyle:
      "Terms objections: 'your competitor is cheaper', 'we need better terms', 'justify this line item'.",
  },
];

// ---------------------------------------------------------------------------
// 3. BASE SCRIPTS
// ---------------------------------------------------------------------------
const SCRIPTS = [
  {
    name: "Discovery Call",
    scriptType: "discovery",
    stage: "discovery",
    complexity: "med",
    offer: "Diagnostic working session",
    body: `OPENING: Thanks for making the time. Before I tell you anything about what we do, I'd like to understand your world so I don't waste your time pitching the wrong thing.

AGENDA: Here's how this'll go — I'll ask a handful of questions for about ten minutes, then if it makes sense I'll show you exactly how we'd approach it. If it's not a fit, I'll tell you straight.

DISCOVERY: Walk me through how things work today. What's the biggest bottleneck? When did it start costing you real time or money? What have you tried? If we fixed it, what changes?

NEXT STEP: Based on what you've shared, here's what I'd suggest as a next step...`,
  },
  {
    name: "Closing Call",
    scriptType: "closing",
    stage: "close",
    complexity: "high",
    offer: "Full engagement / signed agreement",
    body: `RECAP: Last time we agreed the core problem is [PAIN], it's costing you [IMPACT], and you wanted [OUTCOME] by [DATE]. Still accurate?

VALUE FRAME: Here's exactly what you get and what it's worth. Against the cost of another quarter of the problem, the investment is the cheap option.

OFFER: The investment is [PRICE]. Here's what's included and the results timeline.

OBJECTION LOOP: Whatever comes up — price, timing, approval — I'll isolate it, reframe it, and confirm. 'If that weren't an issue, would you move forward?'

CLOSE: Let's lock it in. I can get you started [DATE]. Does that work, or would [ALT] be better?`,
  },
  {
    name: "Follow-Up",
    scriptType: "followup",
    stage: "open",
    complexity: "low",
    offer: "Re-engagement / book the next meeting",
    body: `OPENING: Hey [NAME], following up on our conversation — I've been thinking about [PAIN] you mentioned.

VALUE NUDGE: I pulled together a quick idea on how we'd tackle it. No strings — figured it might be useful either way.

RE-ENGAGE: Is solving [PAIN] still a priority this quarter, or has something shifted?

BAMFAM (book a meeting from a meeting): Let's grab 20 minutes [DAY] to walk through it. Does morning or afternoon work better?`,
  },
];

// ---------------------------------------------------------------------------
// 4. KNOWLEDGE CHUNKS from the ACQ Closer Handbook JSONL (topic inferred).
// ---------------------------------------------------------------------------
const JSONL_PATH =
  "/tmp/acq_seed/shards/ACQ_Closer_Handbook/2025-11-03_v1/ACQ_Closer_Handbook_2025-11-03_v1-00000.jsonl";
const KNOWLEDGE_SOURCE = "ACQ Closer Handbook";
const CURATED_SOURCE = "Curated";

const TOPIC_KEYWORDS: Record<string, RegExp> = {
  objections: /objection|price|money|stall|timing|afford|expensive|think about|spouse|budget|loop|rebuttal/i,
  discovery: /discovery|question|pain|qualify|problem|goal|what.s your|dig|uncover/i,
  closing: /\bclose|commit|next step|book|decision|sign|move forward|bamfam/i,
  tone: /\btone\b|breathe the script|pace|inflection|energy|cadence/i,
  opening: /introduction|opening|greeting|rapport|gatekeeper|first call/i,
};

interface JsonlRecord {
  text: string;
  page?: number;
  meta?: { tags?: string[] };
}

function isToc(text: string): boolean {
  return (text.match(/\.\.\.\./g) ?? []).length > 3;
}

function inferTopic(text: string): { topic: string; matched: string[]; score: number } {
  let best = "discovery";
  let bestScore = 0;
  const matched: string[] = [];
  for (const [topic, re] of Object.entries(TOPIC_KEYWORDS)) {
    const all = text.match(new RegExp(re.source, "gi")) ?? [];
    if (all.length > 0) matched.push(topic);
    if (all.length > bestScore) {
      bestScore = all.length;
      best = topic;
    }
  }
  return { topic: best, matched, score: bestScore };
}

const CURATED_CHUNKS = [
  { topic: "objections", content: "When you hear 'it's too expensive', you haven't been told no — you've been told the value isn't clear yet. Re-anchor against the cost of inaction before you ever touch the price." },
  { topic: "objections", content: "'I need to think about it' is almost never about thinking. Isolate it: 'When you say think about it, is it the fit, the price, or the timing?' Then handle the real one." },
  { topic: "objections", content: "The loop: acknowledge, isolate, reframe, confirm. Never argue. 'Fair point — if that weren't an issue, would you move forward?' commits them to everything else." },
  { topic: "objections", content: "On 'I have to talk to my partner', make the buyer the hero of that conversation. Arm them with the answers to the three questions the partner will ask." },
  { topic: "objections", content: "Burned-before buyers don't need a pitch, they need safety. Ask exactly what went wrong last time and explicitly promise how you avoid repeating it." },
  { topic: "discovery", content: "Great discovery is 80% listening. For every claim you want to make, ask a question that lets the prospect make it for you." },
  { topic: "discovery", content: "Quantify the pain in time and dollars. 'How many hours a week does that cost you?' turns a vague problem into a number that justifies action." },
  { topic: "discovery", content: "Always find the emotional driver under the practical one. People buy to move toward status or away from fear — name it out loud." },
  { topic: "discovery", content: "Ask about what they've already tried and why it failed. It reveals the budget, the urgency, and the trap you must avoid." },
  { topic: "closing", content: "Always ask for a specific, time-bound next step. 'Does Tuesday or Thursday work better?' beats 'let me know' every time." },
  { topic: "closing", content: "BAMFAM — Book A Meeting From A Meeting. Never end a call without the next one on the calendar." },
  { topic: "closing", content: "Assume the sale in your language. 'When we get started' frames the yes as already decided and surfaces remaining objections faster." },
  { topic: "tone", content: "Tone carries more than words. Match the prospect's pace, then gently lead it. Calm confidence sells; rushed energy repels." },
  { topic: "tone", content: "Breathe the script — internalize it so it sounds like you, not a teleprompter. Pauses are persuasion; silence after a question is your best tool." },
  { topic: "opening", content: "The opening earns the right to ask questions. Thank them, set a clear agenda, and remove pressure so they relax into honesty." },
];

async function seedKnowledge(): Promise<{ count: number; source: string }> {
  if (existsSync(JSONL_PATH)) {
    const lines = readFileSync(JSONL_PATH, "utf8")
      .split("\n")
      .filter((l) => l.trim().length > 0);

    const candidates: {
      content: string;
      topic: string;
      tags: string[];
      score: number;
    }[] = [];

    for (const line of lines) {
      let rec: JsonlRecord;
      try {
        rec = JSON.parse(line) as JsonlRecord;
      } catch {
        continue;
      }
      const text = (rec.text ?? "").trim();
      if (!text || text.length < 400 || isToc(text)) continue;
      const { topic, matched, score } = inferTopic(text);
      if (score === 0) continue; // keyword-rich only
      const tags = Array.from(new Set([...matched, ...(rec.meta?.tags ?? [])]));
      candidates.push({ content: text, topic, tags, score });
    }

    // Rank by keyword density, take the best ~60 (target band 40-80).
    candidates.sort((a, b) => b.score - a.score);
    const chosen = candidates.slice(0, 60);

    // Idempotent: clear prior rows from this source, then insert.
    await prisma.knowledgeChunk.deleteMany({ where: { source: KNOWLEDGE_SOURCE } });
    for (const c of chosen) {
      await prisma.knowledgeChunk.create({
        data: {
          source: KNOWLEDGE_SOURCE,
          section: null,
          content: c.content,
          topic: c.topic,
          persona: null,
          tags: JSON.stringify(c.tags),
        },
      });
    }
    return { count: chosen.length, source: KNOWLEDGE_SOURCE };
  }

  // Fallback: curated chunks.
  await prisma.knowledgeChunk.deleteMany({ where: { source: CURATED_SOURCE } });
  for (const c of CURATED_CHUNKS) {
    await prisma.knowledgeChunk.create({
      data: {
        source: CURATED_SOURCE,
        section: null,
        content: c.content,
        topic: c.topic,
        persona: null,
        tags: JSON.stringify([c.topic]),
      },
    });
  }
  return { count: CURATED_CHUNKS.length, source: CURATED_SOURCE };
}

async function main() {
  // Personas
  for (const p of PERSONAS) {
    await prisma.persona.upsert({
      where: { name: p.name },
      update: {
        description: p.description,
        toneRules: p.toneRules,
        signaturePhrases: JSON.stringify(p.signaturePhrases),
        bestFor: p.bestFor,
        switchTo: p.switchTo,
      },
      create: {
        name: p.name,
        description: p.description,
        toneRules: p.toneRules,
        signaturePhrases: JSON.stringify(p.signaturePhrases),
        bestFor: p.bestFor,
        switchTo: p.switchTo,
      },
    });
  }

  // Buyer archetypes
  for (const a of ARCHETYPES) {
    await prisma.buyerArchetype.upsert({
      where: { name: a.name },
      update: {
        traits: a.traits,
        buyingTrigger: a.buyingTrigger,
        recommendedPersona: a.recommendedPersona,
        objectionStyle: a.objectionStyle,
      },
      create: a,
    });
  }

  // Base scripts
  for (const s of SCRIPTS) {
    await prisma.script.upsert({
      where: { name: s.name },
      update: {
        body: s.body,
        scriptType: s.scriptType,
        offer: s.offer,
        stage: s.stage,
        complexity: s.complexity,
        active: true,
      },
      create: {
        name: s.name,
        body: s.body,
        scriptType: s.scriptType,
        offer: s.offer,
        stage: s.stage,
        complexity: s.complexity,
        active: true,
      },
    });
  }

  const knowledge = await seedKnowledge();

  const [personas, archetypes, scripts, chunks] = await Promise.all([
    prisma.persona.count(),
    prisma.buyerArchetype.count(),
    prisma.script.count(),
    prisma.knowledgeChunk.count(),
  ]);

  console.log(
    `Seed complete -> personas:${personas} archetypes:${archetypes} scripts:${scripts} chunks:${chunks} (knowledge source: ${knowledge.source})`
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
