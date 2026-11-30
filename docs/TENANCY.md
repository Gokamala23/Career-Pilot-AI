# Workspace tenancy and authorization

CareerPilot enforces tenant isolation in application queries and mutations. It does **not** claim or rely on PostgreSQL row-level security (RLS).

## Authorization rules

- Every workspace API first calls `requireWorkspaceMembership(userId, workspaceId)`. A nonmember receives the same 404 response as an unknown workspace.
- Privileged actions call `requireWorkspaceRole` with the roles allowed for that action. Owners control workspace settings and role changes. Coaches can view members and invite seekers. Only owners can grant coach or owner roles.
- Owners and coaches may work with workspace records. Seekers must be scoped to their own `ownerId` for applications, contacts, tasks, documents, and knowledge sources. Use `ownerScopedWhere` for collection queries and include `workspaceId` plus the actor owner ID in single-record reads, updates, and deletes.
- Use `assertWorkspaceRecordLinks` before writing delegated records. It verifies owner membership and that linked companies, opportunities, applications, interviews, and documents belong to the workspace and are visible to the actor. Add equivalent checks for any new relation type.
- Never query or mutate a workspace record by ID alone. Combine the ID with `workspaceId` and, for seekers, `ownerId`. Return 404 for missing, peer-owned, and cross-workspace IDs.

## Membership lifecycle

Workspace creation and initial owner membership are atomic. Invitations store only a SHA-256 token hash, expire after seven days, and can be accepted once by a signed-in account whose email matches the invitation. Coaches can invite seekers; only owners can grant privileged roles.

Only an owner can change roles. A workspace must retain at least one owner. Removing an owner or anyone who owns records requires owner authorization and an explicit target member; all owned applications, contacts, tasks, documents, and knowledge sources transfer in the same serializable transaction as membership removal. Member-removal and owner-role changes lock the workspace row while enforcing the last-owner rule.

## Adding an API

For each new workspace endpoint:

1. Resolve the signed-in user from `auth()`; never accept an actor ID from request data.
2. Require membership before querying workspace data.
3. Gate role-specific actions.
4. Scope every record query and mutation by workspace and, for seekers, owner.
5. Validate every linked record and assigned owner in that same workspace.
6. Keep multi-record ownership or membership changes inside one transaction.

Current management routes are under `/api/workspaces`; invitation acceptance is `/api/invitations/accept`. These are API foundations; product UI and authorization integration tests are tracked separately.
