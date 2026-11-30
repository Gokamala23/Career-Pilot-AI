import { z } from "zod";

const cleanList = (maxItems: number, required = false) => z.array(z.string().trim().min(1).max(60)).min(required ? 1 : 0).max(maxItems).transform((items) => [...new Map(items.map((item) => [item.toLocaleLowerCase(), item])).values()]);

export const candidateProfileSchema = z.object({
  headline: z.string().trim().min(2).max(120),
  summary: z.string().trim().max(1200).optional().default(""),
  yearsExperience: z.number().min(0).max(60),
  skills: cleanList(40, true),
  desiredRoles: cleanList(20).optional().default([]),
  locations: cleanList(20).optional().default([]),
  minSalary: z.number().int().min(0).max(100_000_000).nullable().optional(),
});

export type CandidateProfileInput = z.infer<typeof candidateProfileSchema>;

export function profileWriteData(input: CandidateProfileInput) {
  return { headline: input.headline, summary: input.summary || null, yearsExperience: input.yearsExperience, skills: input.skills, desiredRoles: input.desiredRoles, locations: input.locations, ...(input.minSalary !== undefined ? { minSalary: input.minSalary } : {}) };
}
