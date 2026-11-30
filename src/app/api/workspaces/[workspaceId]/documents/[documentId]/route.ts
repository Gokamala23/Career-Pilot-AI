import { WorkspaceRole } from "@prisma/client";
import { NextResponse } from "next/server";
import { auth } from "@/server/auth";
import { requestRagSourceDeletion } from "@/inngest/events";
import { db } from "@/server/db";
import { deleteDocument, StorageConfigurationError } from "@/server/r2";
import { accessErrorResponse, requireWorkspaceMembership } from "@/server/tenancy";

type Context = { params: Promise<{ workspaceId: string; documentId: string }> };
export async function DELETE(_request: Request, { params }: Context) {
  try {
    const session = await auth(); const { workspaceId, documentId } = await params;
    const member = await requireWorkspaceMembership(session?.user?.id, workspaceId);
    const document = await db.document.findFirst({ where: { id: documentId, workspaceId, ...(member.role === WorkspaceRole.SEEKER ? { ownerId: session!.user!.id } : {}) }, include: { resumeVersions: { select: { storageKey: true } } } });
    if (!document) return NextResponse.json({ error: "Document not found." }, { status: 404 });
    const keys = [...new Set([document.storageKey, ...document.resumeVersions.map((version) => version.storageKey).filter((key): key is string => Boolean(key))])];
    for (const key of keys) await deleteDocument(key);
    await db.document.delete({ where: { id: document.id } });
    await requestRagSourceDeletion({ workspaceId, type: "DOCUMENT", sourceId: document.id });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    if (error instanceof StorageConfigurationError) return NextResponse.json({ error: error.message, code: "STORAGE_UNAVAILABLE" }, { status: 503 });
    return accessErrorResponse(error);
  }
}
