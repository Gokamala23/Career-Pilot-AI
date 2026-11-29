import { ApplicationStage, Prisma, WorkspaceRole } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/server/auth";
import { db } from "@/server/db";
import { canTransitionStage } from "@/lib/application-stages";
import { accessErrorResponse, requireWorkspaceMembership, WorkspaceAccessError } from "@/server/tenancy";

const updateSchema = z.object({ stage: z.nativeEnum(ApplicationStage), note: z.string().trim().max(1000).optional(), outcomeNotes: z.string().trim().max(2000).optional() });
type Context = { params: Promise<{ workspaceId: string; opportunityId: string }> };

export async function PATCH(request: Request, { params }: Context) {
  try {
    const session = await auth();
    const { workspaceId, opportunityId } = await params;
    await requireWorkspaceMembership(session?.user?.id, workspaceId);
    let body: unknown;
    try { body = await request.json(); } catch { return NextResponse.json({ error: "Choose a valid pipeline stage." }, { status: 400 }); }
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Choose a valid pipeline stage and keep notes within 2,000 characters." }, { status: 400 });
    const updated = await db.$transaction(async (tx) => {
      const currentMember = await tx.membership.findUnique({ where: { workspaceId_userId: { workspaceId, userId: session!.user!.id } }, select: { role: true } });
      if (!currentMember) throw new WorkspaceAccessError(404, "Workspace not found.");
      const scopedWhere = { opportunityId, workspaceId, ...(currentMember.role === WorkspaceRole.SEEKER ? { ownerId: session!.user!.id } : {}) };
      const application = await tx.application.findFirst({ where: scopedWhere });
      if (!application) throw new WorkspaceAccessError(404, "Opportunity not found.");
      if (!canTransitionStage(application.stage, parsed.data.stage)) throw new WorkspaceAccessError(409, `Cannot move an application from ${application.stage} to ${parsed.data.stage}.`);
      const changedStage = application.stage !== parsed.data.stage;
      const now = new Date();
      const result = await tx.application.update({ where: { id: application.id }, data: { stage: parsed.data.stage, lastStageAt: changedStage ? now : application.lastStageAt, ...(parsed.data.stage === ApplicationStage.APPLIED && !application.appliedAt ? { appliedAt: now } : {}), ...(parsed.data.outcomeNotes !== undefined ? { outcomeNotes: parsed.data.outcomeNotes || null } : {}) } });
      if (changedStage) await tx.decisionEvent.create({ data: { applicationId: application.id, fromStage: application.stage, toStage: parsed.data.stage, note: parsed.data.note || null } });
      await tx.auditEvent.create({ data: { workspaceId, userId: session!.user!.id, action: changedStage ? "application.stage_changed" : "application.outcome_notes_updated", entityType: "Application", entityId: application.id, metadata: { from: application.stage, to: parsed.data.stage } } });
      return result;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    return NextResponse.json({ application: updated });
  } catch (error) { return accessErrorResponse(error); }
}
