import { z } from "zod";

export const opportunityInputSchema = z.object({
  title: z.string().trim().min(2).max(160),
  company: z.string().trim().max(120).optional().default(""),
  location: z.string().trim().max(160).optional().default(""),
  sourceUrl: z.string().trim().max(2048).optional().default(""),
  description: z.string().trim().max(30_000).optional().default(""),
});

export function validateOpportunityInput(input: z.infer<typeof opportunityInputSchema>) {
  if (!input.sourceUrl && !input.description) return "Add a job URL or paste its description.";
  if (input.sourceUrl) {
    try {
      const url = new URL(input.sourceUrl);
      if (url.protocol !== "http:" && url.protocol !== "https:") return "Use a valid HTTP or HTTPS job URL.";
    } catch { return "Use a valid HTTP or HTTPS job URL."; }
  }
  return null;
}
