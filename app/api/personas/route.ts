import { prisma } from "@/lib/db";
import { json, serverError } from "@/lib/api";

export async function GET() {
  try {
    const personas = await prisma.persona.findMany({ orderBy: { name: "asc" } });
    return json(personas);
  } catch {
    return serverError("Failed to load personas");
  }
}
