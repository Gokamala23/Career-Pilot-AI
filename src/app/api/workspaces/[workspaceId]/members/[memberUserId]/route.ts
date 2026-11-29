import { Prisma, WorkspaceRole } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/server/auth";
import { db } from "@/server/db";
import { accessErrorResponse, requireWorkspaceMembership, requireWorkspaceRole, WorkspaceAccessError } from "@/server/tenancy";

const updateSchema = z.object({ role: z.nativeEnum(WorkspaceRole) });
const removeSchema = z.object({ reassignToUserId: z.string().cuid().optional() });
type Context = { params: Promise<{ workspaceId: string; memberUserId: string }> };

export async function PATCH(request: Request, { params }: Context) {
  try {
    const session = await auth();
    const { workspaceId, memberUserId } = await params;
    const actor = await requireWorkspaceMembership(session?.user?.id, workspaceId);
    requireWorkspaceRole(actor.role, [WorkspaceRole.OWNER]);
    let body: unknown;
    try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Choose a valid workspace role." }, { status: 400 });
    const updated = await db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "Workspace" WHERE "id" = ${workspaceId} FOR UPDATE`;
      const currentActor = await tx.membership.findUnique({ where: { workspaceId_userId: { workspaceId, userId: session!.user!.id } }, select: { id: true, role: true } });
      if (!currentActor) throw new WorkspaceAccessError(404, "Workspace not found.");
      if (currentActor.role !== WorkspaceRole.OWNER) throw new WorkspaceAccessError(403, "Only workspace owners can change member roles.");
      const member = await tx.membership.findUnique({ where: { workspaceId_userId: { workspaceId, userId: memberUserId } } });
      if (!member) throw new WorkspaceAccessError(404, "Workspace member not found.");
      if (member.role === WorkspaceRole.OWNER && parsed.data.role !== WorkspaceRole.OWNER && await tx.membership.count({ where: { workspaceId, role: WorkspaceRole.OWNER } }) <= 1) throw new WorkspaceAccessError(409, "A workspace must keep at least one owner.");
      const result = await tx.membership.update({ where: { id: member.id }, data: { role: parsed.data.role } });
      await tx.auditEvent.create({ data: { workspaceId, userId: session!.user!.id, action: "workspace.member.role_changed", entityType: "Membership", entityId: memberUserId, metadata: { from: member.role, to: parsed.data.role } } });
      return result;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    return NextResponse.json({ membership: updated });
  } catch (error) { return accessErrorResponse(error); }
}

export async function DELETE(request: Request, { params }: Context) {
  try {
    const session = await auth();
    const { workspaceId, memberUserId } = await params;
    const actor = await requireWorkspaceMembership(session?.user?.id, workspaceId);
    requireWorkspaceRole(actor.role, [WorkspaceRole.OWNER, WorkspaceRole.COACH]);
    let body: unknown = {};
    try { if (request.headers.get("content-length") !== "0") body = await request.json(); } catch { body = {}; }
    const parsed = removeSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Invalid reassignment target." }, { status: 400 });
    const transferId = parsed.data.reassignToUserId;
    const counts = await db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "Workspace" WHERE "id" = ${workspaceId} FOR UPDATE`;
      const currentActor = await tx.membership.findUnique({ where: { workspaceId_userId: { workspaceId, userId: session!.user!.id } } });
      if (!currentActor || (currentActor.role !== WorkspaceRole.OWNER && currentActor.role !== WorkspaceRole.COACH)) throw new WorkspaceAccessError(404, "Workspace not found.");
      const member = await tx.membership.findUnique({ where: { workspaceId_userId: { workspaceId, userId: memberUserId } } });
      if (!member) throw new WorkspaceAccessError(404, "Workspace member not found.");
      const [applications, contacts, tasks, documents, sources] = await Promise.all([
        tx.application.count({ where: { workspaceId, ownerId: memberUserId } }), tx.contact.count({ where: { workspaceId, ownerId: memberUserId } }),
        tx.task.count({ where: { workspaceId, ownerId: memberUserId } }), tx.document.count({ where: { workspaceId, ownerId: memberUserId } }),
        tx.knowledgeSource.count({ where: { workspaceId, ownerId: memberUserId } }),
      ]);
      const total = applications + contacts + tasks + documents + sources;
      if ((member.role === WorkspaceRole.OWNER || total > 0) && currentActor.role !== WorkspaceRole.OWNER) throw new WorkspaceAccessError(403, "Only an owner can remove a member with ownership responsibilities.");
      if (member.role === WorkspaceRole.OWNER && await tx.membership.count({ where: { workspaceId, role: WorkspaceRole.OWNER } }) <= 1) throw new WorkspaceAccessError(409, "A workspace must keep at least one owner.");
      if (total > 0 && !transferId) throw new WorkspaceAccessError(409, "Reassign this member’s workspace records before removal.");
      if (transferId && (transferId === memberUserId || !await tx.membership.findUnique({ where: { workspaceId_userId: { workspaceId, userId: transferId } }, select: { id: true } }))) throw new WorkspaceAccessError(400, "The reassignment target must be another member of this workspace.");
      if (transferId) {
        await Promise.all([
          tx.application.updateMany({ where: { workspaceId, ownerId: memberUserId }, data: { ownerId: transferId } }),
          tx.contact.updateMany({ where: { workspaceId, ownerId: memberUserId }, data: { ownerId: transferId } }),
          tx.task.updateMany({ where: { workspaceId, ownerId: memberUserId }, data: { ownerId: transferId } }),
          tx.document.updateMany({ where: { workspaceId, ownerId: memberUserId }, data: { ownerId: transferId } }),
          tx.knowledgeSource.updateMany({ where: { workspaceId, ownerId: memberUserId }, data: { ownerId: transferId } }),
        ]);
      }
      await tx.membership.delete({ where: { id: member.id } });
      await tx.auditEvent.create({ data: { workspaceId, userId: session!.user!.id, action: "workspace.member.removed", entityType: "Membership", entityId: memberUserId, metadata: { reassignedTo: transferId ?? null } } });
      return { applications, contacts, tasks, documents, sources, total };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    return NextResponse.json({ removed: true, reassignedRecords: counts.total });
  } catch (error) { return accessErrorResponse(error); }
}
