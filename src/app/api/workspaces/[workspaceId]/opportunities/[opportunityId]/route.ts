import { WorkspaceRole } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/server/auth";
import { db } from "@/server/db";
import { accessErrorResponse, requireWorkspaceMembership } from "@/server/tenancy";

const updateSchema = z.object({ isSaved: z.boolean() });
type Context = { params: Promise<{ workspaceId: string; opportunityId: string }> };

export async function PATCH(request: Request, { params }: Context) {
  try {
    const session = await auth();
    const { workspaceId, opportunityId } = await params;
    const membership = await requireWorkspaceMembership(session?.user?.id, workspaceId);
    let body: unknown;
    try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid update." }, { status: 400 }); }
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Choose a valid saved state." }, { status: 400 });
    const application = await db.application.findFirst({ where: { opportunityId, workspaceId, ...(membership.role === WorkspaceRole.SEEKER ? { ownerId: session!.user!.id } : {}) }, select: { id: true } });
    if (!application) return NextResponse.json({ error: "Opportunity not found." }, { status: 404 });
    const updated = await db.application.update({ where: { id: application.id }, data: { isSaved: parsed.data.isSaved }, select: { id: true, isSaved: true } });
    return NextResponse.json({ application: updated });
  } catch (error) { return accessErrorResponse(error); }
}
