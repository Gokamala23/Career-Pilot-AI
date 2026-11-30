import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/server/auth";
import { db } from "@/server/db";

const inputSchema = z.object({ token: z.string().min(20).max(128) });

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id || !session.user.email) return NextResponse.json({ error: "Sign in to accept this invitation." }, { status: 401 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "This invitation is invalid or expired." }, { status: 400 }); }
  const parsed = inputSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "This invitation is invalid or expired." }, { status: 400 });
  const tokenHash = createHash("sha256").update(parsed.data.token).digest("hex");
  try {
    const workspaceId = await db.$transaction(async (tx) => {
      const invitation = await tx.workspaceInvitation.findUnique({ where: { tokenHash } });
      if (!invitation || invitation.acceptedAt || invitation.expiresAt <= new Date() || invitation.email !== session.user!.email!.toLowerCase()) throw new Error("Invitation unavailable.");
      if (await tx.membership.findUnique({ where: { workspaceId_userId: { workspaceId: invitation.workspaceId, userId: session.user!.id } }, select: { id: true } })) throw new Error("Already a member.");
      const accepted = await tx.workspaceInvitation.updateMany({ where: { id: invitation.id, acceptedAt: null, expiresAt: { gt: new Date() } }, data: { acceptedAt: new Date() } });
      if (accepted.count !== 1) throw new Error("Invitation already accepted.");
      await tx.membership.create({ data: { workspaceId: invitation.workspaceId, userId: session.user!.id, role: invitation.role } });
      await tx.auditEvent.create({ data: { workspaceId: invitation.workspaceId, userId: session.user!.id, action: "workspace.invitation.accepted", entityType: "Membership", entityId: session.user!.id } });
      return invitation.workspaceId;
    });
    return NextResponse.json({ workspaceId });
  } catch { return NextResponse.json({ error: "This invitation is invalid or expired." }, { status: 400 }); }
}
