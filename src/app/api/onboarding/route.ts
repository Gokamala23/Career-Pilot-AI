import { createHash, randomBytes } from "node:crypto";
import { WorkspaceRole } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/server/auth";
import { db } from "@/server/db";
import { requestCandidateProfileIndex } from "@/inngest/events";
import { candidateProfileSchema, profileWriteData } from "@/server/candidate-profile";

const onboardingSchema = candidateProfileSchema.extend({ workspaceName: z.string().trim().min(2).max(80).optional(), invitationToken: z.string().min(20).max(128).optional() });

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id || !session.user.email) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Enter valid onboarding details." }, { status: 400 }); }
  const parsed = onboardingSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Add a headline, experience from 0 to 60 years, and valid skill details." }, { status: 400 });
  if (!parsed.data.invitationToken && !parsed.data.workspaceName) return NextResponse.json({ error: "Enter a workspace name or join with an invitation link." }, { status: 400 });
  const inviteTokenHash = parsed.data.invitationToken ? createHash("sha256").update(parsed.data.invitationToken).digest("hex") : null;
  try {
    const result = await db.$transaction(async (tx) => {
      let workspaceId: string;
      let role: WorkspaceRole;
      if (inviteTokenHash) {
        const invitation = await tx.workspaceInvitation.findUnique({ where: { tokenHash: inviteTokenHash } });
        if (!invitation || invitation.acceptedAt || invitation.expiresAt <= new Date() || invitation.email !== session.user!.email!.toLowerCase()) throw new Error("Invitation unavailable.");
        if (await tx.membership.findUnique({ where: { workspaceId_userId: { workspaceId: invitation.workspaceId, userId: session.user!.id } }, select: { id: true } })) throw new Error("Already a member.");
        const accepted = await tx.workspaceInvitation.updateMany({ where: { id: invitation.id, acceptedAt: null, expiresAt: { gt: new Date() } }, data: { acceptedAt: new Date() } });
        if (accepted.count !== 1) throw new Error("Invitation already accepted.");
        await tx.membership.create({ data: { workspaceId: invitation.workspaceId, userId: session.user!.id, role: invitation.role } });
        workspaceId = invitation.workspaceId;
        role = invitation.role;
      } else {
        const existing = await tx.membership.findFirst({ where: { userId: session.user!.id }, orderBy: { createdAt: "asc" }, select: { workspaceId: true, role: true } });
        if (existing) { workspaceId = existing.workspaceId; role = existing.role; }
        else {
          const name = parsed.data.workspaceName!;
          const slug = `${name.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48) || "workspace"}-${randomBytes(4).toString("hex")}`;
          const workspace = await tx.workspace.create({ data: { name, slug } });
          await tx.membership.create({ data: { workspaceId: workspace.id, userId: session.user!.id, role: WorkspaceRole.OWNER } });
          workspaceId = workspace.id;
          role = WorkspaceRole.OWNER;
        }
      }
      const profile = await tx.candidateProfile.upsert({ where: { userId: session.user!.id }, create: { userId: session.user!.id, ...profileWriteData(parsed.data) }, update: profileWriteData(parsed.data) });
      await tx.auditEvent.create({ data: { workspaceId, userId: session.user!.id, action: "candidate.onboarding.completed", entityType: "CandidateProfile", entityId: profile.id } });
      return { workspaceId, role, profile };
    });
    await requestCandidateProfileIndex({ profileId: result.profile.id, userId: session.user.id });
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "This invitation is invalid, expired, or already used. Check it and try again." }, { status: 400 });
  }
}
