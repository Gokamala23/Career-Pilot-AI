import { WorkspaceRole } from "@prisma/client";
import { NextResponse } from "next/server";
import { auth } from "@/server/auth";
import { db } from "@/server/db";
import { extractDocumentText } from "@/server/document-files";
import { getDocumentBytes, StorageConfigurationError } from "@/server/r2";
import { accessErrorResponse, requireWorkspaceMembership } from "@/server/tenancy";

type Context = { params: Promise<{ workspaceId: string; documentId: string }> };
export async function POST(_request: Request, { params }: Context) {
  try {
    const session = await auth(); const { workspaceId, documentId } = await params;
    const member = await requireWorkspaceMembership(session?.user?.id, workspaceId);
    const document = await db.document.findFirst({ where: { id: documentId, workspaceId, ...(member.role === WorkspaceRole.SEEKER ? { ownerId: session!.user!.id } : {}) }, select: { storageKey: true, mimeType: true } });
    if (!document) return NextResponse.json({ error: "Document not found." }, { status: 404 });
    const bytes = await getDocumentBytes(document.storageKey);
    try { return NextResponse.json({ text: await extractDocumentText(bytes, document.mimeType) }); }
    catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "The document could not be read." }, { status: 422 }); }
  } catch (error) {
    if (error instanceof StorageConfigurationError) return NextResponse.json({ error: error.message, code: "STORAGE_UNAVAILABLE" }, { status: 503 });
    return accessErrorResponse(error);
  }
}
