import { InterviewKind, InterviewResult, WorkspaceRole } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/server/auth";
import { db } from "@/server/db";
import { accessErrorResponse, requireWorkspaceMembership } from "@/server/tenancy";

const updateSchema = z.object({ type: z.nativeEnum(InterviewKind).optional(), scheduledAt: z.string().datetime().optional(), durationMins: z.number().int().min(10).max(480).optional(), interviewer: z.string().trim().max(160).optional().nullable(), notes: z.string().trim().max(5000).optional().nullable(), outcome: z.nativeEnum(InterviewResult).optional() }).refine((data) => Object.keys(data).length > 0, "Provide fields to update.");
type Context = { params: Promise<{ workspaceId: string; interviewId: string }> };

export async function PATCH(request: Request, { params }: Context) {
  try {
    const session = await auth(); const { workspaceId, interviewId } = await params;
    const member = await requireWorkspaceMembership(session?.user?.id, workspaceId);
    let body: unknown; try { body = await request.json(); } catch { return NextResponse.json({ error: "Enter valid interview updates." }, { status: 400 }); }
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Enter valid interview updates." }, { status: 400 });
    const where = { id: interviewId, workspaceId, ...(member.role === WorkspaceRole.SEEKER ? { application: { ownerId: session!.user!.id } } : {}) };
    const existing = await db.interview.findFirst({ where, select: { id: true } });
    if (!existing) return NextResponse.json({ error: "Interview not found." }, { status: 404 });
    const interview = await db.interview.update({ where: { id: existing.id }, data: { ...parsed.data, ...(parsed.data.scheduledAt ? { scheduledAt: new Date(parsed.data.scheduledAt) } : {}) } });
    return NextResponse.json({ interview });
  } catch (error) { return accessErrorResponse(error); }
}

export async function DELETE(_request: Request, { params }: Context) {
  try {
    const session = await auth(); const { workspaceId, interviewId } = await params;
    const member = await requireWorkspaceMembership(session?.user?.id, workspaceId);
    const where = { id: interviewId, workspaceId, ...(member.role === WorkspaceRole.SEEKER ? { application: { ownerId: session!.user!.id } } : {}) };
    const interview = await db.interview.findFirst({ where, select: { id: true } });
    if (!interview) return NextResponse.json({ error: "Interview not found." }, { status: 404 });
    await db.interview.delete({ where: { id: interview.id } });
    return NextResponse.json({ deleted: true });
  } catch (error) { return accessErrorResponse(error); }
}
