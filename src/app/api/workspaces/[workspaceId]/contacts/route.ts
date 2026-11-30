import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/server/auth";
import { db } from "@/server/db";
import { accessErrorResponse, assertWorkspaceRecordLinks, ownerScopedWhere, requireWorkspaceMembership } from "@/server/tenancy";
import { recordOwnerId, requireWorkspaceOwner } from "@/server/workspace-records";

const contactSchema = z.object({ name: z.string().trim().min(2).max(120), role: z.string().trim().max(120).optional().nullable(), email: z.string().trim().email().max(254).optional().nullable(), linkedinUrl: z.string().trim().url().max(2048).optional().nullable(), relationship: z.string().trim().max(120).optional().nullable(), lastInteraction: z.string().datetime().optional().nullable(), nextAction: z.string().trim().max(240).optional().nullable(), notes: z.string().trim().max(5000).optional().nullable(), companyId: z.string().max(128).optional().nullable(), ownerId: z.string().max(128).optional() });
type Context = { params: Promise<{ workspaceId: string }> };

export async function GET(_request: Request, { params }: Context) {
  try {
    const session = await auth(); const { workspaceId } = await params;
    const member = await requireWorkspaceMembership(session?.user?.id, workspaceId);
    const contacts = await db.contact.findMany({ where: ownerScopedWhere(member.role, session!.user!.id, { workspaceId }), include: { company: { select: { id: true, name: true } } }, orderBy: { name: "asc" }, take: 200 });
    return NextResponse.json({ contacts });
  } catch (error) { return accessErrorResponse(error); }
}

export async function POST(request: Request, { params }: Context) {
  try {
    const session = await auth(); const { workspaceId } = await params;
    const member = await requireWorkspaceMembership(session?.user?.id, workspaceId);
    let body: unknown; try { body = await request.json(); } catch { return NextResponse.json({ error: "Enter valid contact details." }, { status: 400 }); }
    const parsed = contactSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Add a contact name and valid contact details." }, { status: 400 });
    const ownerId = recordOwnerId(session!.user!.id, member.role, parsed.data.ownerId);
    await requireWorkspaceOwner(workspaceId, ownerId);
    await assertWorkspaceRecordLinks(workspaceId, { companyId: parsed.data.companyId, ownerId }, session!.user!.id, member.role);
    const contact = await db.contact.create({ data: { ...parsed.data, workspaceId, ownerId, lastInteraction: parsed.data.lastInteraction ? new Date(parsed.data.lastInteraction) : null } });
    return NextResponse.json({ contact }, { status: 201 });
  } catch (error) { return accessErrorResponse(error); }
}
