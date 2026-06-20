import { prisma } from "@/lib/db";
import { json, serverError } from "@/lib/api";

export async function GET() {
  try {
    const scripts = await prisma.script.findMany({
      where: { active: true },
      orderBy: { name: "asc" },
    });
    return json(scripts);
  } catch {
    return serverError("Failed to load scripts");
  }
}
