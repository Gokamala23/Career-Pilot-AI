import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/server/auth";
import { db } from "@/server/db";
import { accessErrorResponse, ownerScopedWhere, requireWorkspaceMembership } from "@/server/tenancy";

const updateSchema = z.object({ subject: z.string().trim().max(240).optional().nullable(), body: z.string().trim().min(1).max(12000).optional(), approved: z.boolean().optional() }).refine((data) => Object.keys(data).length > 0, "Provide fields to update.");
type Context = { params: Promise<{ workspaceId: string; contactId: string; messageId: string }> };

async function findScopedMessage(workspaceId: string, contactId: string, messageId: string, userId: string, role: Parameters<typeof ownerScopedWhere>[0]) {
  const contact = await db.contact.findFirst({ where: ownerScopedWhere(role, userId, { id: contactId, workspaceId }), select: { id: true } });
  if (!contact) return null;
  return db.outreachMessage.findFirst({ where: { id: messageId, contactId }, select: { id: true } });
}

export async function PATCH(request: Request, { params }: Context) {
  try {
    const session = await auth(); const { workspaceId, contactId, messageId } = await params;
    const member = await requireWorkspaceMembership(session?.user?.id, workspaceId);
    let body: unknown; try { body = await request.json(); } catch { return NextResponse.json({ error: "Enter valid message updates." }, { status: 400 }); }
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Enter valid message updates." }, { status: 400 });
    const message = await findScopedMessage(workspaceId, contactId, messageId, session!.user!.id, member.role);
    if (!message) return NextResponse.json({ error: "Outreach message not found." }, { status: 404 });
    return NextResponse.json({ message: await db.outreachMessage.update({ where: { id: message.id }, data: parsed.data }) });
  } catch (error) { return accessErrorResponse(error); }
}

export async function DELETE(_request: Request, { params }: Context) {
  try {
    const session = await auth(); const { workspaceId, contactId, messageId } = await params;
    const member = await requireWorkspaceMembership(session?.user?.id, workspaceId);
    const message = await findScopedMessage(workspaceId, contactId, messageId, session!.user!.id, member.role);
    if (!message) return NextResponse.json({ error: "Outreach message not found." }, { status: 404 });
    await db.outreachMessage.delete({ where: { id: message.id } });
    return NextResponse.json({ deleted: true });
  } catch (error) { return accessErrorResponse(error); }
}
