import { prisma } from "@/lib/db";
import { ReviewForm } from "@/components/ReviewForm";

export const dynamic = "force-dynamic";

export default async function ReviewPage() {
  const personas = await prisma.persona.findMany({
    orderBy: { name: "asc" },
    select: { name: true },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Call Scorecard</h1>
        <p className="mt-1 text-sm pf-muted">
          Paste a call transcript to score it across 6 dimensions and get
          strengths plus improvements.
        </p>
      </div>
      <ReviewForm personaNames={personas.map((p) => p.name)} />
    </div>
  );
}
