import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/server/auth";
import { db } from "@/server/db";
import { accessErrorResponse, ownerScopedWhere, requireWorkspaceMembership } from "@/server/tenancy";
import { requireApplicationForOwner } from "@/server/workspace-records";

const messageSchema = z.object({ subject: z.string().trim().max(240).optional().nullable(), body: z.string().trim().min(1).max(12000), applicationId: z.string().max(128).optional().nullable() });
type Context = { params: Promise<{ workspaceId: string; contactId: string }> };

export async function GET(_request: Request, { params }: Context) {
  try {
    const session = await auth(); const { workspaceId, contactId } = await params;
    const member = await requireWorkspaceMembership(session?.user?.id, workspaceId);
    const contact = await db.contact.findFirst({ where: ownerScopedWhere(member.role, session!.user!.id, { id: contactId, workspaceId }), select: { id: true } });
    if (!contact) return NextResponse.json({ error: "Contact not found." }, { status: 404 });
    const messages = await db.outreachMessage.findMany({ where: { contactId }, orderBy: { createdAt: "desc" }, take: 100 });
    return NextResponse.json({ messages });
  } catch (error) { return accessErrorResponse(error); }
}

export async function POST(request: Request, { params }: Context) {
  try {
    const session = await auth(); const { workspaceId, contactId } = await params;
    const member = await requireWorkspaceMembership(session?.user?.id, workspaceId);
    let body: unknown; try { body = await request.json(); } catch { return NextResponse.json({ error: "Enter valid outreach details." }, { status: 400 }); }
    const parsed = messageSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Add a message and valid optional subject." }, { status: 400 });
    const contact = await db.contact.findFirst({ where: ownerScopedWhere(member.role, session!.user!.id, { id: contactId, workspaceId }), select: { id: true, ownerId: true } });
    if (!contact) return NextResponse.json({ error: "Contact not found." }, { status: 404 });
    if (parsed.data.applicationId) await requireApplicationForOwner(workspaceId, parsed.data.applicationId, contact.ownerId, member.role, session!.user!.id);
    const message = await db.outreachMessage.create({ data: { contactId, subject: parsed.data.subject || null, body: parsed.data.body, applicationId: parsed.data.applicationId || null } });
    return NextResponse.json({ message }, { status: 201 });
  } catch (error) { return accessErrorResponse(error); }
}
