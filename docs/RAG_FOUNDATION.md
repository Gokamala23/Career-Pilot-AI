# RAG indexing foundation

This is an opt-in storage and retrieval foundation. It does not connect retrieval, citations, or saved history to Assistant Chat. Assistant Chat continues to answer from its existing bounded relational workspace context.

## Configuration

RAG is disabled unless `RAG_ENABLED=true`. Enable it only after configuring:

- `GOOGLE_GENERATIVE_AI_API_KEY` for Gemini embeddings.
- `RAG_EMBEDDING_MODEL` (defaults to `gemini-embedding-001`). The schema and validation require 768 dimensions.
- `INNGEST_EVENT_KEY` and `INNGEST_SIGNING_KEY` for event delivery and authenticated function callbacks.
- A PostgreSQL instance with the pgvector 0.8.5 extension. The local Docker image is pinned to `pgvector/pgvector:0.8.5-pg16-bookworm`.

Start the local service with `npm run db:up`, then apply the repository migrations using the documented local-only database commands in `docs/DATABASE_MIGRATIONS.md`. The initial migration creates the `vector` extension, the `KnowledgeSource` and `KnowledgeChunk` tables, the workspace/owner indexes, the composite workspace foreign key, and a cosine HNSW index over `vector(768)`.

Register `/api/inngest` as the Inngest app endpoint. Indexing events are best-effort when a source is written; failed publishing is logged and can be recovered with an owner/coach backfill request at `POST /api/workspaces/{workspaceId}/knowledge/backfill`.

## Indexing behavior

Index jobs contain only a workspace ID, source kind, and source ID. Workers reload the current record under the workspace scope, extract supported document text from R2, normalize it into deterministic sentence-aware chunks (6,000 characters maximum with 600-character overlap), and calculate SHA-256 content hashes. Embeddings are requested in bounded batches, checked for the configured dimension and finite, nonzero values, then normalized before storage.

An unchanged source hash, model, dimension, and index version skips work. Changed sources replace their chunks inside a transaction. Each source is serialized through Inngest concurrency, retried four times, and marked `FAILED` after retry exhaustion. Missing sources are removed. Workspace backfills revalidate the requester as an owner or coach, prune removed source records, and queue current sources in bounded batches.

Supported source kinds are workspace documents, member candidate profiles, and job opportunities that have an application. Remote job URLs are stored as metadata; workers do not fetch them. Unsupported document formats are recorded as failed without retrying.

## Retrieval and access

`POST /api/workspaces/{workspaceId}/knowledge/search` validates a bounded query and result limit, applies the existing workspace AI rate limit, embeds the query, and searches only `READY` chunks in that workspace. SEEKER memberships are additionally restricted to their own source records. OWNER and COACH memberships may retrieve any source in their authorized workspace. The response returns source identifiers, chunk text, metadata, and similarity; callers must not expose it outside the same authorized workspace.

The vector table has no Prisma model field for `embedding` because Prisma does not support PostgreSQL's vector type. Writes and similarity searches therefore use parameterized SQL; vector literals are validated and parameterized rather than interpolated into SQL text.

## Recovery and limits

Publishing is bounded by `INNGEST_PUBLISH_TIMEOUT_MS` (default 2 seconds, maximum 10 seconds). Request handlers continue their primary save when a source-index event fails; the backfill endpoint is the recovery path. Retrieval returns a controlled disabled/configuration response until RAG and its dependencies are available. Keep `RAG_ENABLED=false` in environments without a configured worker and embedding provider.

Assistant Chat remains relational-context-only. Connecting these search results to chat, adding citations, or persisting chat history requires a separately reviewed change.
