import { prisma } from "@/lib/db";
import { PersonaCard } from "@/components/PersonaCard";
import { ArchetypeCard } from "@/components/ArchetypeCard";

export const dynamic = "force-dynamic";

export default async function LibraryPage() {
  const [personas, archetypes] = await Promise.all([
    prisma.persona.findMany({ orderBy: { name: "asc" } }),
    prisma.buyerArchetype.findMany({ orderBy: { name: "asc" } }),
  ]);

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Swipe File</h1>
        <p className="mt-1 text-sm pf-muted">
          The seeded coach personas and buyer archetypes you can flow scripts
          through.
        </p>
      </div>

      <section>
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wide pf-muted">
          Coach Personas ({personas.length})
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {personas.map((p) => (
            <PersonaCard
              key={p.id}
              persona={{
                id: p.id,
                name: p.name,
                description: p.description,
                toneRules: p.toneRules,
                signaturePhrases: p.signaturePhrases,
                bestFor: p.bestFor,
                switchTo: p.switchTo,
              }}
            />
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wide pf-muted">
          Buyer Archetypes ({archetypes.length})
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {archetypes.map((a) => (
            <ArchetypeCard
              key={a.id}
              archetype={{
                id: a.id,
                name: a.name,
                traits: a.traits,
                buyingTrigger: a.buyingTrigger,
                recommendedPersona: a.recommendedPersona,
                objectionStyle: a.objectionStyle,
              }}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
