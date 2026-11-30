import { z } from "zod";

const shortList = z.array(z.string().trim().min(1).max(100)).max(10);
export const resumeMatchSchema = z.object({
  score: z.number().int().min(0).max(100),
  summary: z.string().trim().min(1).max(500),
  strengths: shortList,
  missingSkills: z.array(z.string().trim().min(1).max(60)).max(20),
  roadmap: z.array(z.object({ skill: z.string().trim().min(1).max(60), steps: z.array(z.string().trim().min(1).max(180)).max(4) }).strict()).max(5),
}).strict();

export const skillPathsSchema = z.object({ paths: z.array(z.object({ skillA: z.string().trim().min(1).max(60), skillB: z.string().trim().min(1).max(60), relationship: z.enum(["TRANSFERABLE", "PREREQUISITE", "RELATED"]), strength: z.number().min(0).max(1), reason: z.string().trim().min(1).max(240), estimatedTime: z.string().trim().min(1).max(80) }).strict()).max(10) }).strict();
