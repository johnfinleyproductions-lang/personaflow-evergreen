import { prisma } from "@/lib/db";
import { json, badRequest, serverError } from "@/lib/api";
import { reviewSchema } from "@/lib/validation";
import { reviewTranscript } from "@/lib/review";

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return badRequest("Invalid JSON body");
  }

  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) {
    return badRequest("Validation failed", parsed.error.flatten());
  }

  try {
    const { card, reviewId, usedOllama } = await reviewTranscript(prisma, parsed.data);
    return json({ reviewId, card, usedOllama });
  } catch (e) {
    console.error(e);
    return serverError("Failed to review transcript");
  }
}
