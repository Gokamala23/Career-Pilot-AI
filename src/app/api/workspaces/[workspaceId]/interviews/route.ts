import { InterviewKind, WorkspaceRole } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/server/auth";
import { db } from "@/server/db";
import { accessErrorResponse, requireWorkspaceMembership, WorkspaceAccessError } from "@/server/tenancy";

const createSchema = z.object({ applicationId: z.string().max(128), type: z.nativeEnum(InterviewKind).default(InterviewKind.OTHER), scheduledAt: z.string().datetime(), durationMins: z.number().int().min(10).max(480).default(60), interviewer: z.string().trim().max(160).optional().nullable(), notes: z.string().trim().max(5000).optional().nullable() });
type Context = { params: Promise<{ workspaceId: string }> };

export async function GET(_request: Request, { params }: Context) {
  try {
    const session = await auth(); const { workspaceId } = await params;
    const member = await requireWorkspaceMembership(session?.user?.id, workspaceId);
    const interviews = await db.interview.findMany({ where: { workspaceId, ...(member.role === WorkspaceRole.SEEKER ? { application: { ownerId: session!.user!.id } } : {}) }, include: { application: { include: { opportunity: { include: { company: { select: { name: true } } } } } } }, orderBy: { scheduledAt: "asc" }, take: 200 });
    return NextResponse.json({ interviews });
  } catch (error) { return accessErrorResponse(error); }
}

export async function POST(request: Request, { params }: Context) {
  try {
    const session = await auth(); const { workspaceId } = await params;
    const member = await requireWorkspaceMembership(session?.user?.id, workspaceId);
    let body: unknown; try { body = await request.json(); } catch { return NextResponse.json({ error: "Enter valid interview details." }, { status: 400 }); }
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Choose a role, valid time, and interview details." }, { status: 400 });
    const application = await db.application.findFirst({ where: { id: parsed.data.applicationId, workspaceId, ...(member.role === WorkspaceRole.SEEKER ? { ownerId: session!.user!.id } : {}) }, select: { id: true } });
    if (!application) throw new WorkspaceAccessError(404, "Application not found.");
    const interview = await db.interview.create({ data: { ...parsed.data, workspaceId, scheduledAt: new Date(parsed.data.scheduledAt), applicationId: application.id } });
    return NextResponse.json({ interview }, { status: 201 });
  } catch (error) { return accessErrorResponse(error); }
}
