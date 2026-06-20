import type { PrismaClient, Persona, BuyerArchetype, Script } from "@prisma/client";
import type { CallPlan, DealContext, ObjectionResponse } from "./types";
import { parseArr } from "./types";
import { retrieveChunks, snippet, type RetrievedChunk } from "./knowledge";
import * as ollama from "./ollama";

export interface GenerateInput {
  baseScript: Script;
  persona: Persona;
  buyer: BuyerArchetype;
  deal: Omit<DealContext, "buyerArchetypeId">;
}

export interface GenerateResult {
  plan: CallPlan;
  usedOllama: boolean;
  personaNotes: string;
  buyerNotes: string;
}

// ---------------------------------------------------------------------------
// Public entry: primary = Ollama (if reachable), fallback = deterministic.
// Always returns a valid CallPlan; never throws.
// ---------------------------------------------------------------------------
export async function generateCallPlan(
  prisma: PrismaClient,
  input: GenerateInput
): Promise<GenerateResult> {
  const { persona, buyer, deal } = input;

  // Retrieve supporting knowledge once; both paths use it.
  const query = `${buyer.objectionStyle} ${deal.pain} ${deal.biggestObjection} ${persona.toneRules}`;
  const objectionChunks = await retrieveChunks(prisma, {
    topics: ["objections"],
    query: `${deal.biggestObjection} ${buyer.objectionStyle}`,
    limit: 4,
  });
  const discoveryChunks = await retrieveChunks(prisma, {
    topics: ["discovery"],
    query: `${deal.pain} ${query}`,
    limit: 3,
  });
  const closingChunks = await retrieveChunks(prisma, {
    topics: ["closing"],
    query: `${deal.biggestObjection} commit next step`,
    limit: 2,
  });

  const personaNotes = `Coach style: ${persona.description} Lead with: ${persona.toneRules}. If ${buyer.name} stalls, switch to ${persona.switchTo}.`;
  const buyerNotes = `Buyer: ${buyer.traits} Trigger: ${buyer.buyingTrigger}. Objection style: ${buyer.objectionStyle}.`;

  // ---- PRIMARY: Ollama ----
  const model = await ollama.detectModel();
  if (model) {
    const prompt = buildPrompt(input, {
      objectionChunks,
      discoveryChunks,
      closingChunks,
    });
    const raw = await ollama.chat(prompt, model);
    const parsed = raw ? safeParsePlan(raw) : null;
    if (parsed) {
      return { plan: parsed, usedOllama: true, personaNotes, buyerNotes };
    }
    // parse failed -> fall through to deterministic
  }

  // ---- FALLBACK: deterministic composer (default path) ----
  const plan = composeDeterministic(input, {
    objectionChunks,
    discoveryChunks,
    closingChunks,
  });
  return { plan, usedOllama: false, personaNotes, buyerNotes };
}

// ---------------------------------------------------------------------------
// Prompt construction for the LLM path.
// ---------------------------------------------------------------------------
function buildPrompt(
  input: GenerateInput,
  chunks: {
    objectionChunks: RetrievedChunk[];
    discoveryChunks: RetrievedChunk[];
    closingChunks: RetrievedChunk[];
  }
): string {
  const { baseScript, persona, buyer, deal } = input;
  const phrases = parseArr(persona.signaturePhrases).join(" | ");
  const knowledge = [
    ...chunks.discoveryChunks,
    ...chunks.objectionChunks,
    ...chunks.closingChunks,
  ]
    .map((c, i) => `[${i + 1}] (${c.topic}) ${snippet(c.content, 320)}`)
    .join("\n");

  return `You are an elite sales call planner. Produce a tailored call plan as STRICT JSON only (no prose, no markdown fences).

COACH PERSONA: ${persona.name}
Tone rules: ${persona.toneRules}
Signature phrases: ${phrases}

BUYER ARCHETYPE: ${buyer.name}
Traits: ${buyer.traits}
Buying trigger: ${buyer.buyingTrigger}
Objection style: ${buyer.objectionStyle}

DEAL CONTEXT:
- What is being sold: ${deal.whatYouSell}
- Price: ${deal.price}
- Prospect pain: ${deal.pain}
- Lead source: ${deal.leadSource}
- Biggest expected objection: ${deal.biggestObjection}

BASE SCRIPT (${baseScript.scriptType}/${baseScript.stage}):
${baseScript.body}

REFERENCE KNOWLEDGE (ground your objection handling in these):
${knowledge}

Return EXACTLY this JSON shape and nothing else:
{
  "opening": "string, 2-3 sentences in the coach tone using a signature phrase",
  "discoveryQuestions": ["3-5 questions"],
  "painMap": ["3-4 bullet mappings from pain to consequence"],
  "valueFraming": "string framing value in the coach signature",
  "likelyObjections": ["3-4 objections this buyer will raise"],
  "objectionResponses": [{"objection":"string","response":"string","nextQuestion":"string"}],
  "cta": "string, a concrete next-step ask",
  "recap": "string, 1-2 sentence recap to send after the call"
}`;
}

function safeParsePlan(raw: string): CallPlan | null {
  // Strip code fences and grab the first {...} block.
  const cleaned = raw.replace(/```json|```/g, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    const obj = JSON.parse(cleaned.slice(start, end + 1));
    const plan: CallPlan = {
      opening: String(obj.opening ?? ""),
      discoveryQuestions: toStrArr(obj.discoveryQuestions),
      painMap: toStrArr(obj.painMap),
      valueFraming: String(obj.valueFraming ?? ""),
      likelyObjections: toStrArr(obj.likelyObjections),
      objectionResponses: toObjArr(obj.objectionResponses),
      cta: String(obj.cta ?? ""),
      recap: String(obj.recap ?? ""),
    };
    // Minimal validity check: need at least an opening and one objection.
    if (!plan.opening || plan.objectionResponses.length === 0) return null;
    return plan;
  } catch {
    return null;
  }
}

function toStrArr(v: unknown): string[] {
  return Array.isArray(v) ? v.map((x) => String(x)).filter(Boolean) : [];
}
function toObjArr(v: unknown): ObjectionResponse[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter((o) => o && typeof o === "object")
    .map((o) => {
      const r = o as Record<string, unknown>;
      return {
        objection: String(r.objection ?? ""),
        response: String(r.response ?? ""),
        nextQuestion: String(r.nextQuestion ?? ""),
      };
    })
    .filter((o) => o.objection);
}

// ---------------------------------------------------------------------------
// DETERMINISTIC composer. Builds every CallPlan section from seeded fields +
// retrieved chunks via templates. This is the default demo path.
// ---------------------------------------------------------------------------
function composeDeterministic(
  input: GenerateInput,
  chunks: {
    objectionChunks: RetrievedChunk[];
    discoveryChunks: RetrievedChunk[];
    closingChunks: RetrievedChunk[];
  }
): CallPlan {
  const { persona, buyer, deal } = input;
  const phrases = parseArr(persona.signaturePhrases);
  const sig = phrases[0] ?? "Let's build this together.";
  const sig2 = phrases[1] ?? sig;

  const opening = `${greeting(persona.name)} I know ${lower(
    deal.leadSource
  )} brought us together, so let's make this worth your time. "${sig}" In the next few minutes I want to understand ${lower(
    deal.pain
  )} and see if ${deal.whatYouSell} is the right fit — no pressure either way.`;

  const discoveryQuestions = dedupe([
    `Walk me through how ${lower(deal.pain)} is showing up for you week to week.`,
    `When did ${lower(deal.pain)} start costing you real time or money?`,
    `What have you already tried to fix it, and where did it fall short?`,
    `If we solved ${lower(deal.pain)}, what would change for you in 90 days?`,
    `Who else weighs in before a decision like ${lower(deal.whatYouSell)} gets made?`,
  ]).slice(0, 5);

  const painMap = [
    `Surface pain: ${cap(deal.pain)}.`,
    `Hidden cost: every week ${lower(deal.pain)} continues, momentum and revenue leak out.`,
    `Emotional driver: ${buyer.buyingTrigger}.`,
    `Status quo risk: doing nothing keeps ${lower(deal.pain)} compounding while ${lower(
      buyer.traits
    )}.`,
  ];

  const valueFraming = `Frame ${deal.whatYouSell} (at ${deal.price}) not as a cost but as the fastest path past ${lower(
    deal.pain
  )}. In the ${persona.name} voice: "${sig2}" Tie the price to the trigger — ${lower(
    buyer.buyingTrigger
  )} — so ${deal.price} reads as the cheap option versus another quarter of the problem.`;

  // Objections: buyer's biggest + style-derived, grounded in retrieved chunks.
  const styleObjections = objectionsFromStyle(buyer.objectionStyle, deal);
  const likelyObjections = dedupe([
    cap(deal.biggestObjection),
    ...styleObjections,
  ]).slice(0, 4);

  const objectionResponses: ObjectionResponse[] = likelyObjections.map(
    (obj, i) => {
      const chunk = input
        ? chunks.objectionChunks[i % Math.max(chunks.objectionChunks.length, 1)]
        : undefined;
      const grounding = chunk
        ? ` (Playbook cue: ${snippet(chunk.content, 140)})`
        : "";
      return {
        objection: obj,
        response: `${acknowledge(persona.name)} ${reframe(
          obj,
          deal,
          buyer
        )}${grounding}`,
        nextQuestion: nextQuestionFor(obj, deal),
      };
    }
  );

  const closeCue = chunks.closingChunks[0]
    ? ` ${snippet(chunks.closingChunks[0].content, 120)}`
    : "";
  const cta = `Ask for the specific next step: "Let's lock a 30-minute working session ${nextWindow()} to map ${lower(
    deal.pain
  )} and get you a plan. Does ${"Tuesday or Thursday"} work better?"${closeCue}`;

  const recap = `Recap to send: We talked through ${lower(
    deal.pain
  )}, why ${lower(buyer.buyingTrigger)} makes now the moment, and how ${
    deal.whatYouSell
  } closes the gap. Next step locked. If ${buyer.name.toLowerCase()} energy stalls, switch to ${persona.switchTo}.`;

  return {
    opening,
    discoveryQuestions,
    painMap,
    valueFraming,
    likelyObjections,
    objectionResponses,
    cta,
    recap,
  };
}

// ---- small template helpers (deterministic, no randomness) ----

function objectionsFromStyle(
  style: string,
  deal: { price: string; pain: string }
): string[] {
  const s = style.toLowerCase();
  const out: string[] = [];
  if (/price|cost|cheap|budget|afford|money/.test(s))
    out.push(`I'm not sure it's worth ${deal.price} right now.`);
  if (/think|time|timing|later|busy|rush/.test(s))
    out.push(`I need to think about it / now isn't the right time.`);
  if (/proof|data|skeptic|evidence|analytic|risk/.test(s))
    out.push(`How do I know this will actually work for us?`);
  if (/spouse|partner|team|board|consensus|others|approval/.test(s))
    out.push(`I have to run this by someone else first.`);
  if (/burned|trust|before|scam|guarantee/.test(s))
    out.push(`We tried something like this before and got burned.`);
  if (out.length === 0) {
    out.push(`I need to think about it.`, `Is it really worth the price?`);
  }
  return out;
}

function reframe(
  obj: string,
  deal: { price: string; pain: string; whatYouSell: string },
  buyer: { buyingTrigger: string }
): string {
  const o = obj.toLowerCase();
  if (/price|worth|\$|cost|expensive|afford/.test(o))
    return `Totally fair to weigh the spend. Let's compare it to the cost of another quarter of ${lower(
      deal.pain
    )} — that's the real number ${deal.price} is up against.`;
  if (/think|time|timing|later/.test(o))
    return `"I need to think about it" usually means one piece isn't clear yet. What's the part that needs more thought — the fit, the price, or the timing?`;
  if (/work|proof|know|data/.test(o))
    return `Smart to want proof. Here's what changes when ${lower(
      buyer.buyingTrigger
    )} — and I'll show you exactly how we de-risk the first 30 days.`;
  if (/someone|spouse|partner|team|board|run this/.test(o))
    return `Of course — let's make you the hero in that conversation. What will they want to know, and what's their biggest hesitation likely to be?`;
  if (/burned|before|tried/.test(o))
    return `That makes you exactly the right kind of careful. What specifically went wrong last time? I want to make sure we don't repeat it.`;
  return `I hear you. Let's slow down on that one — what's underneath it for you?`;
}

function nextQuestionFor(obj: string, deal: { pain: string }): string {
  const o = obj.toLowerCase();
  if (/price|worth|\$|cost|expensive|afford|budget/.test(o))
    return `If price weren't the issue, would you move forward today?`;
  if (/think|time|timing/.test(o))
    return `What would need to be true for this to be an easy yes?`;
  if (/work|proof|know/.test(o))
    return `What proof would make you confident enough to start?`;
  if (/someone|spouse|partner|team|board/.test(o))
    return `When can we get them on a quick call together?`;
  if (/burned|before|tried/.test(o))
    return `What would we need to do differently this time?`;
  return `What's the one thing holding you back from solving ${lower(
    deal.pain
  )} now?`;
}

function greeting(persona: string): string {
  if (persona.includes("Challenger"))
    return "Thanks for making time — I'll be direct because I think you'll respect that.";
  if (persona.includes("Relationship"))
    return "Really glad we connected — first, how's your week actually going?";
  if (persona.includes("Consultant"))
    return "Appreciate you carving out the time — let's treat this like a working session.";
  if (persona.includes("Negotiator"))
    return "Thanks for the time — let's find a deal that works for both of us.";
  if (persona.includes("Objection"))
    return "Thanks for being straight with me — bring me your toughest questions.";
  return "Thanks for the time — let's build something that actually fits.";
}

function acknowledge(persona: string): string {
  if (persona.includes("Challenger")) return "Here's the honest read:";
  if (persona.includes("Relationship")) return "I get it, and I appreciate you sharing that.";
  if (persona.includes("Negotiator")) return "Fair point — let's work it.";
  return "Good — I'm glad you raised it.";
}

function nextWindow(): string {
  return "this week";
}

function lower(s: string): string {
  const t = (s ?? "").trim();
  return t ? t[0].toLowerCase() + t.slice(1) : t;
}
function cap(s: string): string {
  const t = (s ?? "").trim();
  return t ? t[0].toUpperCase() + t.slice(1) : t;
}
function dedupe(arr: string[]): string[] {
  return Array.from(new Set(arr.map((x) => x.trim()))).filter(Boolean);
}
