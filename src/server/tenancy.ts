import { WorkspaceRole } from "@prisma/client";
import { db } from "@/server/db";

export class WorkspaceAccessError extends Error {
  constructor(public readonly status: 400 | 401 | 403 | 404 | 409, message: string) {
    super(message);
    this.name = "WorkspaceAccessError";
  }
}

export async function requireWorkspaceMembership(userId: string | undefined, workspaceId: string) {
  if (!userId) throw new WorkspaceAccessError(401, "Authentication required.");
  const membership = await db.membership.findUnique({ where: { workspaceId_userId: { workspaceId, userId } }, include: { workspace: true } });
  if (!membership) throw new WorkspaceAccessError(404, "Workspace not found.");
  return membership;
}

export function requireWorkspaceRole(role: WorkspaceRole, allowed: WorkspaceRole[]) {
  if (!allowed.includes(role)) throw new WorkspaceAccessError(403, "You do not have permission to perform this action.");
}

export function ownerScopedWhere<T extends Record<string, unknown>>(role: WorkspaceRole, userId: string, where: T) {
  return { ...where, ...(role === WorkspaceRole.SEEKER ? { ownerId: userId } : {}) };
}

export async function assertWorkspaceRecordLinks(workspaceId: string, links: { companyId?: string | null; opportunityId?: string | null; applicationId?: string | null; interviewId?: string | null; documentId?: string | null; ownerId?: string | null }, actorId: string, role: WorkspaceRole) {
  const ownerId = links.ownerId ?? actorId;
  if (role === WorkspaceRole.SEEKER && ownerId !== actorId) throw new WorkspaceAccessError(404, "Record not found.");
  if (!await db.membership.findUnique({ where: { workspaceId_userId: { workspaceId, userId: ownerId } }, select: { id: true } })) throw new WorkspaceAccessError(404, "Record not found.");
  const company = links.companyId ? await db.company.findFirst({ where: { id: links.companyId, workspaceId }, select: { id: true } }) : null;
  if (links.companyId && !company) throw new WorkspaceAccessError(404, "Record not found.");
  const opportunity = links.opportunityId ? await db.jobOpportunity.findFirst({ where: { id: links.opportunityId, workspaceId }, select: { id: true, companyId: true } }) : null;
  if (links.opportunityId && !opportunity) throw new WorkspaceAccessError(404, "Record not found.");
  if (company && opportunity?.companyId && company.id !== opportunity.companyId) throw new WorkspaceAccessError(404, "Record not found.");
  if (links.applicationId && !await db.application.findFirst({ where: { id: links.applicationId, workspaceId, ...(role === WorkspaceRole.SEEKER ? { ownerId: actorId } : {}) }, select: { id: true } })) throw new WorkspaceAccessError(404, "Record not found.");
  if (links.interviewId && !await db.interview.findFirst({ where: { id: links.interviewId, workspaceId, ...(role === WorkspaceRole.SEEKER ? { application: { ownerId: actorId } } : {}), ...(links.applicationId ? { applicationId: links.applicationId } : {}) }, select: { id: true } })) throw new WorkspaceAccessError(404, "Record not found.");
  if (links.documentId && !await db.document.findFirst({ where: { id: links.documentId, workspaceId, ...(role === WorkspaceRole.SEEKER ? { ownerId: actorId } : {}) }, select: { id: true } })) throw new WorkspaceAccessError(404, "Record not found.");
}

export function accessErrorResponse(error: unknown) {
  if (error instanceof WorkspaceAccessError) return Response.json({ error: error.message }, { status: error.status });
  return Response.json({ error: "The request could not be completed." }, { status: 500 });
}
