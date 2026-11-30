import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma, WorkspaceRole } from "@prisma/client";
import { auth } from "@/server/auth";
import { db } from "@/server/db";
import { accessErrorResponse, requireWorkspaceMembership, requireWorkspaceRole, WorkspaceAccessError } from "@/server/tenancy";

const updateSchema = z.object({ name: z.string().trim().min(2).max(80) });
type Context = { params: Promise<{ workspaceId: string }> };

export async function PATCH(request: Request, { params }: Context) {
  try {
    const session = await auth();
    const { workspaceId } = await params;
    const member = await requireWorkspaceMembership(session?.user?.id, workspaceId);
    requireWorkspaceRole(member.role, [WorkspaceRole.OWNER]);
    let body: unknown;
    try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Workspace name must be between 2 and 80 characters." }, { status: 400 });
    const workspace = await db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "Workspace" WHERE "id" = ${workspaceId} FOR UPDATE`;
      const currentActor = await tx.membership.findUnique({ where: { workspaceId_userId: { workspaceId, userId: session!.user!.id } }, select: { role: true } });
      if (!currentActor) throw new WorkspaceAccessError(404, "Workspace not found.");
      requireWorkspaceRole(currentActor.role, [WorkspaceRole.OWNER]);
      const updated = await tx.workspace.update({ where: { id: workspaceId }, data: { name: parsed.data.name } });
      await tx.auditEvent.create({ data: { workspaceId, userId: session!.user!.id, action: "workspace.renamed", entityType: "Workspace", entityId: workspaceId } });
      return updated;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    return NextResponse.json({ workspace });
  } catch (error) { return accessErrorResponse(error); }
}

export async function DELETE(_request: Request, { params }: Context) {
  try {
    const session = await auth();
    const { workspaceId } = await params;
    const member = await requireWorkspaceMembership(session?.user?.id, workspaceId);
    requireWorkspaceRole(member.role, [WorkspaceRole.OWNER]);
    await db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "Workspace" WHERE "id" = ${workspaceId} FOR UPDATE`;
      const currentActor = await tx.membership.findUnique({ where: { workspaceId_userId: { workspaceId, userId: session!.user!.id } }, select: { role: true } });
      if (!currentActor) throw new WorkspaceAccessError(404, "Workspace not found.");
      requireWorkspaceRole(currentActor.role, [WorkspaceRole.OWNER]);
      await tx.workspace.delete({ where: { id: workspaceId } });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    return NextResponse.json({ deleted: true });
  } catch (error) { return accessErrorResponse(error); }
}
