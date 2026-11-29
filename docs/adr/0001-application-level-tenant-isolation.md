# ADR 0001: Enforce workspace tenancy in the application layer

- Status: Accepted
- Date: 2026-11-29

## Context

CareerPilot uses PostgreSQL and Prisma. Workspace records carry a `workspaceId`; several personal records also carry an `ownerId`. The current application connects through one database role and uses Prisma queries for its workspace operations.

## Decision

Every workspace query and mutation will enforce membership, role, workspace, and owner constraints in application code through shared authorization helpers. Cross-workspace and peer-owned identifiers return 404. Linked records and delegated owners must be checked before writes. Membership removal and ownership transfer are transactional.

This project does not claim PostgreSQL row-level security. Database RLS would require a separate design for per-request database identity/context and migration/connection-pooling behavior.

## Consequences

- New APIs must follow the checklist in [TENANCY.md](../TENANCY.md).
- Authorization coverage must include outsiders, peer seekers, coaches, and owners.
- A future move to database RLS requires a new ADR and a verified connection-context strategy; it must not be implied by this implementation.
