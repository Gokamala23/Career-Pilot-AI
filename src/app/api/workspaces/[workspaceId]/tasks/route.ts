import { TaskStatus, WorkspaceRole } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/server/auth";
import { db } from "@/server/db";
import { accessErrorResponse, requireWorkspaceMembership } from "@/server/tenancy";
import { recordOwnerId, requireApplicationForOwner, requireInterviewForApplication, requireWorkspaceOwner } from "@/server/workspace-records";

const taskSchema = z.object({ title: z.string().trim().min(2).max(200), description: z.string().trim().max(5000).optional().nullable(), status: z.nativeEnum(TaskStatus).default(TaskStatus.OPEN), dueAt: z.string().datetime().optional().nullable(), applicationId: z.string().max(128).optional().nullable(), interviewId: z.string().max(128).optional().nullable(), ownerId: z.string().max(128).optional() });
type Context = { params: Promise<{ workspaceId: string }> };

export async function GET(_request: Request, { params }: Context) {
  try {
    const session = await auth(); const { workspaceId } = await params;
    const member = await requireWorkspaceMembership(session?.user?.id, workspaceId);
    const tasks = await db.task.findMany({ where: { workspaceId, ...(member.role === WorkspaceRole.SEEKER ? { ownerId: session!.user!.id } : {}) }, include: { application: { include: { opportunity: { select: { title: true } } } }, interview: { select: { scheduledAt: true, interviewer: true } } }, orderBy: [{ dueAt: "asc" }, { createdAt: "desc" }], take: 300 });
    return NextResponse.json({ tasks });
  } catch (error) { return accessErrorResponse(error); }
}

export async function POST(request: Request, { params }: Context) {
  try {
    const session = await auth(); const { workspaceId } = await params;
    const member = await requireWorkspaceMembership(session?.user?.id, workspaceId);
    let body: unknown; try { body = await request.json(); } catch { return NextResponse.json({ error: "Enter valid task details." }, { status: 400 }); }
    const parsed = taskSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Add a task title and valid optional details." }, { status: 400 });
    const ownerId = recordOwnerId(session!.user!.id, member.role, parsed.data.ownerId);
    await requireWorkspaceOwner(workspaceId, ownerId);
    if (parsed.data.applicationId) await requireApplicationForOwner(workspaceId, parsed.data.applicationId, ownerId, member.role, session!.user!.id);
    if (parsed.data.interviewId) await requireInterviewForApplication(workspaceId, parsed.data.interviewId, parsed.data.applicationId, ownerId, member.role, session!.user!.id);
    const task = await db.task.create({ data: { ...parsed.data, workspaceId, ownerId, dueAt: parsed.data.dueAt ? new Date(parsed.data.dueAt) : null, completedAt: parsed.data.status === TaskStatus.DONE ? new Date() : null } });
    return NextResponse.json({ task }, { status: 201 });
  } catch (error) { return accessErrorResponse(error); }
}
