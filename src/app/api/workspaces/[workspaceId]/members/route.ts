import { createHash, randomBytes } from "node:crypto";
import { WorkspaceRole } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/server/auth";
import { db } from "@/server/db";
import { sendWorkspaceInvitation } from "@/server/invitation-email";
import { accessErrorResponse, requireWorkspaceMembership, requireWorkspaceRole, WorkspaceAccessError } from "@/server/tenancy";

const inviteSchema = z.object({ email: z.string().trim().email().max(254), role: z.nativeEnum(WorkspaceRole).default(WorkspaceRole.SEEKER) });
type Context = { params: Promise<{ workspaceId: string }> };

export async function GET(_request: Request, { params }: Context) {
  try {
    const session = await auth();
    const { workspaceId } = await params;
    const current = await requireWorkspaceMembership(session?.user?.id, workspaceId);
    requireWorkspaceRole(current.role, [WorkspaceRole.OWNER, WorkspaceRole.COACH]);
    const members = await db.membership.findMany({ where: { workspaceId }, include: { user: { select: { id: true, name: true, email: true, image: true } } }, orderBy: [{ role: "asc" }, { createdAt: "asc" }] });
    return NextResponse.json({ members });
  } catch (error) { return accessErrorResponse(error); }
}

export async function POST(request: Request, { params }: Context) {
  try {
    const session = await auth();
    const { workspaceId } = await params;
    const current = await requireWorkspaceMembership(session?.user?.id, workspaceId);
    requireWorkspaceRole(current.role, [WorkspaceRole.OWNER, WorkspaceRole.COACH]);
    let body: unknown;
    try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
    const parsed = inviteSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Enter a valid email and workspace role." }, { status: 400 });
    const role = parsed.data.role;
    if (current.role !== WorkspaceRole.OWNER && role !== WorkspaceRole.SEEKER) return NextResponse.json({ error: "Only workspace owners can invite coaches or owners." }, { status: 403 });
    const email = parsed.data.email.toLowerCase();
    const token = randomBytes(32).toString("base64url");
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const invitation = await db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "Workspace" WHERE "id" = ${workspaceId} FOR UPDATE`;
      const currentActor = await tx.membership.findUnique({ where: { workspaceId_userId: { workspaceId, userId: session!.user!.id } }, select: { role: true } });
      if (!currentActor || (currentActor.role !== WorkspaceRole.OWNER && currentActor.role !== WorkspaceRole.COACH)) throw new WorkspaceAccessError(404, "Workspace not found.");
      if (currentActor.role !== WorkspaceRole.OWNER && role !== WorkspaceRole.SEEKER) throw new WorkspaceAccessError(403, "Only workspace owners can invite coaches or owners.");
      const user = await tx.user.findUnique({ where: { email }, select: { id: true } });
      if (user && await tx.membership.findUnique({ where: { workspaceId_userId: { workspaceId, userId: user.id } }, select: { id: true } })) throw new WorkspaceAccessError(409, "This person is already a workspace member.");
      return tx.workspaceInvitation.create({ data: { workspaceId, email, role, tokenHash, invitedById: session!.user!.id, expiresAt } });
    });
    const inviteUrl = new URL("/accept-invitation", process.env.AUTH_URL || request.url);
    inviteUrl.searchParams.set("token", token);
    try {
      const sent = await sendWorkspaceInvitation({ email, workspaceName: current.workspace.name, inviteUrl: inviteUrl.toString() });
      const devLink = !sent && process.env.NODE_ENV !== "production" ? { developmentInviteUrl: inviteUrl.toString() } : {};
      return NextResponse.json({ invitation: { id: invitation.id, email, role, expiresAt }, ...devLink }, { status: 201 });
    } catch {
      return NextResponse.json({ invitation: { id: invitation.id, email, role, expiresAt }, emailSent: false }, { status: 201 });
    }
  } catch (error) { return accessErrorResponse(error); }
}
