export const RAG_EMBEDDING_DIMENSIONS = 768;
export const DEFAULT_RAG_EMBEDDING_MODEL = "gemini-embedding-001";
export const RAG_CHUNK_MAX_CHARACTERS = 6_000;
export const RAG_CHUNK_OVERLAP_CHARACTERS = 600;

export function getRagConfig(environment: Readonly<Record<string, string | undefined>> = process.env) {
  const enabledValue = (environment.RAG_ENABLED ?? "false").trim().toLowerCase();
  if (enabledValue !== "true" && enabledValue !== "false") throw new Error('RAG_ENABLED must be either "true" or "false".');
  const embeddingModel = environment.RAG_EMBEDDING_MODEL?.trim() || DEFAULT_RAG_EMBEDDING_MODEL;
  if (embeddingModel.length > 120) throw new Error("RAG_EMBEDDING_MODEL must be at most 120 characters.");
  return { enabled: enabledValue === "true", embeddingModel, embeddingDimensions: RAG_EMBEDDING_DIMENSIONS } as const;
}
