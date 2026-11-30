import { TaskStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/server/auth";
import { db } from "@/server/db";
import { accessErrorResponse, ownerScopedWhere, requireWorkspaceMembership } from "@/server/tenancy";
import { recordOwnerId, requireApplicationForOwner, requireInterviewForApplication, requireWorkspaceOwner } from "@/server/workspace-records";

const updateSchema = z.object({ title: z.string().trim().min(2).max(200).optional(), description: z.string().trim().max(5000).optional().nullable(), status: z.nativeEnum(TaskStatus).optional(), dueAt: z.string().datetime().optional().nullable(), applicationId: z.string().max(128).optional().nullable(), interviewId: z.string().max(128).optional().nullable(), ownerId: z.string().max(128).optional() }).refine((data) => Object.keys(data).length > 0, "Provide fields to update.");
type Context = { params: Promise<{ workspaceId: string; taskId: string }> };

export async function PATCH(request: Request, { params }: Context) {
  try {
    const session = await auth(); const { workspaceId, taskId } = await params;
    const member = await requireWorkspaceMembership(session?.user?.id, workspaceId);
    let body: unknown; try { body = await request.json(); } catch { return NextResponse.json({ error: "Enter valid task updates." }, { status: 400 }); }
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Enter valid task updates." }, { status: 400 });
    const existing = await db.task.findFirst({ where: ownerScopedWhere(member.role, session!.user!.id, { id: taskId, workspaceId }) });
    if (!existing) return NextResponse.json({ error: "Task not found." }, { status: 404 });
    const ownerId = recordOwnerId(session!.user!.id, member.role, parsed.data.ownerId ?? existing.ownerId);
    await requireWorkspaceOwner(workspaceId, ownerId);
    const applicationId = parsed.data.applicationId === undefined ? existing.applicationId : parsed.data.applicationId;
    const interviewId = parsed.data.interviewId === undefined ? existing.interviewId : parsed.data.interviewId;
    if (applicationId) await requireApplicationForOwner(workspaceId, applicationId, ownerId, member.role, session!.user!.id);
    if (interviewId) await requireInterviewForApplication(workspaceId, interviewId, applicationId, ownerId, member.role, session!.user!.id);
    const task = await db.task.update({ where: { id: existing.id }, data: { ...parsed.data, ownerId, ...(parsed.data.dueAt !== undefined ? { dueAt: parsed.data.dueAt ? new Date(parsed.data.dueAt) : null } : {}), ...(parsed.data.status !== undefined ? { completedAt: parsed.data.status === TaskStatus.DONE ? (existing.completedAt ?? new Date()) : null } : {}) } });
    return NextResponse.json({ task });
  } catch (error) { return accessErrorResponse(error); }
}

export async function DELETE(_request: Request, { params }: Context) {
  try {
    const session = await auth(); const { workspaceId, taskId } = await params;
    const member = await requireWorkspaceMembership(session?.user?.id, workspaceId);
    const task = await db.task.findFirst({ where: ownerScopedWhere(member.role, session!.user!.id, { id: taskId, workspaceId }), select: { id: true } });
    if (!task) return NextResponse.json({ error: "Task not found." }, { status: 404 });
    await db.task.delete({ where: { id: task.id } });
    return NextResponse.json({ deleted: true });
  } catch (error) { return accessErrorResponse(error); }
}
