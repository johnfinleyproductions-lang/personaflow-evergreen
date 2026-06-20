import { z } from "zod";

export const generateSchema = z.object({
  baseScriptId: z.string().min(1),
  personaId: z.string().min(1),
  buyerArchetypeId: z.string().min(1),
  deal: z.object({
    whatYouSell: z.string().min(1, "Tell us what you sell"),
    price: z.string().min(1, "Add a price"),
    pain: z.string().min(1, "Describe the prospect's pain"),
    leadSource: z.string().min(1, "Add a lead source"),
    biggestObjection: z.string().min(1, "Add the biggest expected objection"),
  }),
});

export type GenerateBody = z.infer<typeof generateSchema>;

export const reviewSchema = z.object({
  transcript: z.string().min(20, "Paste a longer transcript to score"),
  scriptVariantId: z.string().optional(),
  coachPersona: z.string().optional(),
});

export type ReviewBody = z.infer<typeof reviewSchema>;
