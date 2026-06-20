import { prisma } from "@/lib/db";
import { Cockpit } from "@/components/Cockpit";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [personas, archetypes, scripts] = await Promise.all([
    prisma.persona.findMany({ orderBy: { name: "asc" } }),
    prisma.buyerArchetype.findMany({ orderBy: { name: "asc" } }),
    prisma.script.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
  ]);

  return (
    <Cockpit
      personas={personas.map((p) => ({
        id: p.id,
        name: p.name,
        description: p.description,
        toneRules: p.toneRules,
        signaturePhrases: p.signaturePhrases,
        bestFor: p.bestFor,
        switchTo: p.switchTo,
      }))}
      archetypes={archetypes.map((a) => ({
        id: a.id,
        name: a.name,
        traits: a.traits,
        buyingTrigger: a.buyingTrigger,
        recommendedPersona: a.recommendedPersona,
        objectionStyle: a.objectionStyle,
      }))}
      scripts={scripts.map((s) => ({
        id: s.id,
        name: s.name,
        scriptType: s.scriptType,
      }))}
    />
  );
}
