import { prisma } from "@/lib/db";
import { json, badRequest, notFound, serverError } from "@/lib/api";
import { generateSchema } from "@/lib/validation";
import { generateCallPlan } from "@/lib/generate";
import { serializeArr } from "@/lib/types";

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return badRequest("Invalid JSON body");
  }

  const parsed = generateSchema.safeParse(body);
  if (!parsed.success) {
    return badRequest("Validation failed", parsed.error.flatten());
  }
  const { baseScriptId, personaId, buyerArchetypeId, deal } = parsed.data;

  try {
    const [baseScript, persona, buyer] = await Promise.all([
      prisma.script.findUnique({ where: { id: baseScriptId } }),
      prisma.persona.findUnique({ where: { id: personaId } }),
      prisma.buyerArchetype.findUnique({ where: { id: buyerArchetypeId } }),
    ]);

    if (!baseScript) return notFound("Base script not found");
    if (!persona) return notFound("Persona not found");
    if (!buyer) return notFound("Buyer archetype not found");

    const { plan, usedOllama, personaNotes, buyerNotes } =
      await generateCallPlan(prisma, { baseScript, persona, buyer, deal });

    const generatedScript = renderPlanMarkdown(plan, persona.name, buyer.name);

    const variant = await prisma.scriptVariant.create({
      data: {
        baseScriptId,
        personaId,
        buyerArchetypeId,
        generatedScript,
        personaNotes,
        buyerNotes,
        objections: serializeArr(plan.objectionResponses),
        cta: plan.cta,
        createdBy: "demo",
      },
    });

    return json({ variant, plan, usedOllama, persona, buyer });
  } catch (e) {
    console.error(e);
    return serverError("Failed to generate call plan");
  }
}

function renderPlanMarkdown(
  plan: {
    opening: string;
    discoveryQuestions: string[];
    painMap: string[];
    valueFraming: string;
    likelyObjections: string[];
    objectionResponses: { objection: string; response: string; nextQuestion: string }[];
    cta: string;
    recap: string;
  },
  persona: string,
  buyer: string
): string {
  const lines: string[] = [];
  lines.push(`# Game Plan — ${persona} x ${buyer}`);
  lines.push(`\n## Opening\n${plan.opening}`);
  lines.push(
    `\n## Discovery Questions\n${plan.discoveryQuestions.map((q) => `- ${q}`).join("\n")}`
  );
  lines.push(`\n## Pain Map\n${plan.painMap.map((p) => `- ${p}`).join("\n")}`);
  lines.push(`\n## Value Framing\n${plan.valueFraming}`);
  lines.push(
    `\n## Objection Handling\n${plan.objectionResponses
      .map(
        (o) =>
          `- **${o.objection}**\n  - Response: ${o.response}\n  - Next: ${o.nextQuestion}`
      )
      .join("\n")}`
  );
  lines.push(`\n## CTA\n${plan.cta}`);
  lines.push(`\n## Recap\n${plan.recap}`);
  return lines.join("\n");
}
