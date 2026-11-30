# ADR 0002: Feature-gated RAG indexing boundary

## Status

Accepted

## Context

CareerPilot needs a durable, workspace-scoped semantic index for documents, candidate profiles, and captured opportunities. Indexing and retrieval add an external embedding dependency, background processing, and sensitive text storage. The current Assistant Chat is intentionally bounded to relational records and must not silently gain access to uploaded document text.

## Decision

- Store source metadata and chunks in PostgreSQL with pgvector 0.8.5, 768-dimensional Gemini embeddings, and a cosine HNSW index.
- Keep indexing and retrieval disabled by default behind `RAG_ENABLED`.
- Send identifiers only through Inngest; reload every source from PostgreSQL/R2 in the worker under its workspace scope.
- Track owner, source hash, embedding model/dimension, and index version. Replace changed chunks transactionally and make unchanged indexing idempotent.
- Retry bounded asynchronous work and record terminal failures; provide owner/coach-authorized workspace backfill for recovery.
- Enforce workspace scope for every retrieval, with seeker results further restricted to the seeker's own records.
- Keep Assistant Chat disconnected from vector retrieval, citations, and persisted chat history until a separate review approves that product behavior.

## Consequences

RAG can be deployed and indexed without changing Assistant Chat behavior. Operators must configure PostgreSQL/pgvector, Gemini, and Inngest before enabling the feature. Backfill is required to recover missed best-effort indexing events. The vector column is written and queried with parameterized SQL because Prisma models it as an unsupported database type.
