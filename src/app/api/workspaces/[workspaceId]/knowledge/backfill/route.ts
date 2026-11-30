import { WorkspaceRole } from "@prisma/client";
import { NextResponse } from "next/server";
import { auth } from "@/server/auth";
import { requestRagWorkspaceBackfill } from "@/inngest/events";
import { getRagConfig } from "@/server/rag/config";
import { accessErrorResponse, requireWorkspaceMembership, requireWorkspaceRole } from "@/server/tenancy";

type Context = { params: Promise<{ workspaceId: string }> };
export async function POST(_request: Request, { params }: Context) {
  try {
    const session = await auth(); const { workspaceId } = await params;
    const member = await requireWorkspaceMembership(session?.user?.id, workspaceId);
    requireWorkspaceRole(member.role, [WorkspaceRole.OWNER, WorkspaceRole.COACH]);
    if (!getRagConfig().enabled) return NextResponse.json({ error: "RAG indexing is disabled. Set RAG_ENABLED=true to enable backfill.", code: "RAG_DISABLED" }, { status: 503 });
    const delivery = await requestRagWorkspaceBackfill({ workspaceId, requestedBy: session!.user!.id });
    if (!delivery.queued) return NextResponse.json({ error: "The indexing backfill could not be queued.", code: "EVENT_DELIVERY_FAILED", reason: delivery.reason }, { status: 503 });
    return NextResponse.json({ queued: true }, { status: 202 });
  } catch (error) { return accessErrorResponse(error); }
}
