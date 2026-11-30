import { WorkspaceRole } from "@prisma/client";
import { NextResponse } from "next/server";
import { auth } from "@/server/auth";
import { db } from "@/server/db";
import { signDocumentDownload, StorageConfigurationError } from "@/server/r2";
import { accessErrorResponse, requireWorkspaceMembership } from "@/server/tenancy";

type Context = { params: Promise<{ workspaceId: string; documentId: string }> };
export async function GET(request: Request, { params }: Context) {
  try {
    const session = await auth(); const { workspaceId, documentId } = await params;
    const member = await requireWorkspaceMembership(session?.user?.id, workspaceId);
    const document = await db.document.findFirst({ where: { id: documentId, workspaceId, ...(member.role === WorkspaceRole.SEEKER ? { ownerId: session!.user!.id } : {}) }, select: { id: true, storageKey: true, fileName: true, mimeType: true } });
    if (!document) return NextResponse.json({ error: "Document not found." }, { status: 404 });
    const versionId = new URL(request.url).searchParams.get("versionId");
    let file = document;
    if (versionId) {
      const version = await db.resumeVersion.findFirst({ where: { id: versionId, documentId: document.id }, select: { storageKey: true, fileName: true, mimeType: true } });
      if (!version?.storageKey) return NextResponse.json({ error: "Resume version not found." }, { status: 404 });
      file = { ...document, storageKey: version.storageKey, fileName: version.fileName || document.fileName, mimeType: version.mimeType || document.mimeType };
    }
    return NextResponse.json(await signDocumentDownload(file.storageKey, file.fileName, file.mimeType));
  } catch (error) {
    if (error instanceof StorageConfigurationError) return NextResponse.json({ error: error.message, code: "STORAGE_UNAVAILABLE" }, { status: 503 });
    return accessErrorResponse(error);
  }
}
