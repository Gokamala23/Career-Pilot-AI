import { WorkspaceRole } from "@prisma/client";
import { db } from "@/server/db";
import { WorkspaceAccessError } from "@/server/tenancy";

export function recordOwnerId(actorId: string, actorRole: WorkspaceRole, requestedOwnerId?: string | null) {
  const ownerId = requestedOwnerId || actorId;
  if (actorRole === WorkspaceRole.SEEKER && ownerId !== actorId) throw new WorkspaceAccessError(404, "Record not found.");
  return ownerId;
}

export async function requireWorkspaceOwner(workspaceId: string, ownerId: string) {
  const member = await db.membership.findUnique({ where: { workspaceId_userId: { workspaceId, userId: ownerId } }, select: { id: true } });
  if (!member) throw new WorkspaceAccessError(404, "Record not found.");
}

export async function requireApplicationForOwner(workspaceId: string, applicationId: string, ownerId: string, actorRole: WorkspaceRole, actorId: string) {
  const application = await db.application.findFirst({ where: { id: applicationId, workspaceId, ...(actorRole === WorkspaceRole.SEEKER ? { ownerId: actorId } : { ownerId }) }, select: { id: true, ownerId: true } });
  if (!application || application.ownerId !== ownerId) throw new WorkspaceAccessError(404, "Record not found.");
  return application;
}

export async function requireInterviewForApplication(workspaceId: string, interviewId: string, applicationId: string | null | undefined, ownerId: string, actorRole: WorkspaceRole, actorId: string) {
  const interview = await db.interview.findFirst({ where: { id: interviewId, workspaceId, ...(applicationId ? { applicationId } : {}), ...(actorRole === WorkspaceRole.SEEKER ? { application: { ownerId: actorId } } : { application: { ownerId } }) }, select: { id: true, applicationId: true, application: { select: { ownerId: true } } } });
  if (!interview || interview.application.ownerId !== ownerId) throw new WorkspaceAccessError(404, "Record not found.");
  return interview;
}
