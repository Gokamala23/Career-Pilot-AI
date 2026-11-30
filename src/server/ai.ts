import { GoogleGenAI } from "@google/genai";
import type { ZodType } from "zod";
import { MAX_AI_OUTPUT_CHARS } from "@/server/ai-boundaries";

export const AI_MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";

export class AiUnavailableError extends Error {
  constructor(message = "Career intelligence is unavailable right now.") { super(message); this.name = "AiUnavailableError"; }
}

export async function generateValidatedJson<T>(systemInstruction: string, userContent: string, schema: ZodType<T>, maxOutputTokens = 1200): Promise<T> {
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GEMINI_API_KEY;
  if (!apiKey) throw new AiUnavailableError("Gemini is not configured. Add GOOGLE_GENERATIVE_AI_API_KEY to enable job extraction.");
  const ai = new GoogleGenAI({ apiKey });
  const response = await ai.models.generateContent({
    model: AI_MODEL,
    contents: userContent,
    config: { systemInstruction, responseMimeType: "application/json", maxOutputTokens, temperature: 0.1 },
  });
  const text = response.text;
  if (!text || text.length > MAX_AI_OUTPUT_CHARS) throw new AiUnavailableError("Gemini returned an empty or oversized response. Please try again.");
  let untrusted: unknown;
  try { untrusted = JSON.parse(text); }
  catch { throw new AiUnavailableError("Gemini returned malformed JSON. Please try again."); }
  const parsed = schema.safeParse(untrusted);
  if (!parsed.success) throw new AiUnavailableError("Gemini returned data outside the allowed format. Please try again.");
  return parsed.data;
}
