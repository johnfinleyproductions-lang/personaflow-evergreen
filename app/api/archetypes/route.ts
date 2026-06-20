import { prisma } from "@/lib/db";
import { json, serverError } from "@/lib/api";

export async function GET() {
  try {
    const archetypes = await prisma.buyerArchetype.findMany({
      orderBy: { name: "asc" },
    });
    return json(archetypes);
  } catch {
    return serverError("Failed to load archetypes");
  }
}
