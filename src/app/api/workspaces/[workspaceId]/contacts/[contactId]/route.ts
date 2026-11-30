import { WorkspaceRole } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/server/auth";
import { db } from "@/server/db";
import { accessErrorResponse, assertWorkspaceRecordLinks, ownerScopedWhere, requireWorkspaceMembership } from "@/server/tenancy";
import { recordOwnerId, requireWorkspaceOwner } from "@/server/workspace-records";

const updateSchema = z.object({ name: z.string().trim().min(2).max(120).optional(), role: z.string().trim().max(120).optional().nullable(), email: z.string().trim().email().max(254).optional().nullable(), linkedinUrl: z.string().trim().url().max(2048).optional().nullable(), relationship: z.string().trim().max(120).optional().nullable(), lastInteraction: z.string().datetime().optional().nullable(), nextAction: z.string().trim().max(240).optional().nullable(), notes: z.string().trim().max(5000).optional().nullable(), companyId: z.string().max(128).optional().nullable(), ownerId: z.string().max(128).optional() }).refine((data) => Object.keys(data).length > 0, "Provide at least one field to update.");
type Context = { params: Promise<{ workspaceId: string; contactId: string }> };

export async function PATCH(request: Request, { params }: Context) {
  try {
    const session = await auth(); const { workspaceId, contactId } = await params;
    const member = await requireWorkspaceMembership(session?.user?.id, workspaceId);
    let body: unknown; try { body = await request.json(); } catch { return NextResponse.json({ error: "Enter valid contact updates." }, { status: 400 }); }
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Enter valid contact updates." }, { status: 400 });
    const where = ownerScopedWhere(member.role, session!.user!.id, { id: contactId, workspaceId });
    const existing = await db.contact.findFirst({ where });
    if (!existing) return NextResponse.json({ error: "Contact not found." }, { status: 404 });
    const ownerId = recordOwnerId(session!.user!.id, member.role, parsed.data.ownerId ?? existing.ownerId);
    await requireWorkspaceOwner(workspaceId, ownerId);
    await assertWorkspaceRecordLinks(workspaceId, { companyId: parsed.data.companyId ?? existing.companyId, ownerId }, session!.user!.id, member.role);
    const contact = await db.contact.update({ where: { id: existing.id }, data: { ...parsed.data, ownerId, ...(parsed.data.lastInteraction !== undefined ? { lastInteraction: parsed.data.lastInteraction ? new Date(parsed.data.lastInteraction) : null } : {}) } });
    return NextResponse.json({ contact });
  } catch (error) { return accessErrorResponse(error); }
}

export async function DELETE(_request: Request, { params }: Context) {
  try {
    const session = await auth(); const { workspaceId, contactId } = await params;
    const member = await requireWorkspaceMembership(session?.user?.id, workspaceId);
    const where = ownerScopedWhere(member.role, session!.user!.id, { id: contactId, workspaceId });
    const contact = await db.contact.findFirst({ where, select: { id: true } });
    if (!contact) return NextResponse.json({ error: "Contact not found." }, { status: 404 });
    await db.contact.delete({ where: { id: contact.id } });
    return NextResponse.json({ deleted: true });
  } catch (error) { return accessErrorResponse(error); }
}
