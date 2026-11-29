import { randomBytes } from "node:crypto";
import { WorkspaceRole } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/server/auth";
import { db } from "@/server/db";
import { accessErrorResponse, requireWorkspaceMembership } from "@/server/tenancy";

const createSchema = z.object({ name: z.string().trim().min(2).max(80) });

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const memberships = await db.membership.findMany({ where: { userId: session.user.id }, include: { workspace: true }, orderBy: { createdAt: "asc" } });
  return NextResponse.json({ workspaces: memberships.map(({ workspace, role }) => ({ ...workspace, role })) });
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Workspace name must be between 2 and 80 characters." }, { status: 400 });
  const slug = `${parsed.data.name.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48) || "workspace"}-${randomBytes(4).toString("hex")}`;
  const workspace = await db.$transaction(async (tx) => {
    const created = await tx.workspace.create({ data: { name: parsed.data.name, slug } });
    await tx.membership.create({ data: { workspaceId: created.id, userId: session.user.id, role: WorkspaceRole.OWNER } });
    await tx.auditEvent.create({ data: { workspaceId: created.id, userId: session.user.id, action: "workspace.created", entityType: "Workspace", entityId: created.id } });
    return created;
  });
  return NextResponse.json({ workspace: { ...workspace, role: WorkspaceRole.OWNER } }, { status: 201 });
}
