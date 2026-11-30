import { FileKind, Prisma, WorkspaceRole } from "@prisma/client";
import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { auth } from "@/server/auth";
import { requestRagSourceIndex } from "@/inngest/events";
import { db } from "@/server/db";
import { validateDocument, safeFileName } from "@/server/document-files";
import { deleteDocument, putDocument, StorageConfigurationError } from "@/server/r2";
import { accessErrorResponse, requireWorkspaceMembership, WorkspaceAccessError } from "@/server/tenancy";
import { recordOwnerId, requireWorkspaceOwner } from "@/server/workspace-records";

type Context = { params: Promise<{ workspaceId: string }> };
const kinds = new Set(Object.values(FileKind));

export async function GET(_request: Request, { params }: Context) {
  try {
    const session = await auth(); const { workspaceId } = await params;
    const member = await requireWorkspaceMembership(session?.user?.id, workspaceId);
    const documents = await db.document.findMany({ where: { workspaceId, ...(member.role === WorkspaceRole.SEEKER ? { ownerId: session!.user!.id } : {}) }, select: { id: true, ownerId: true, type: true, fileName: true, mimeType: true, sizeBytes: true, createdAt: true, resumeVersions: { select: { id: true, version: true, label: true, fileName: true, sizeBytes: true, createdAt: true }, orderBy: { version: "desc" } } }, orderBy: { createdAt: "desc" }, take: 200 });
    return NextResponse.json({ documents });
  } catch (error) { return accessErrorResponse(error); }
}

export async function POST(request: Request, { params }: Context) {
  let uploadedKey: string | undefined;
  try {
    const session = await auth(); const { workspaceId } = await params;
    const member = await requireWorkspaceMembership(session?.user?.id, workspaceId);
    const form = await request.formData();
    const file = form.get("file");
    const kind = String(form.get("type") || "");
    const existingId = String(form.get("documentId") || "").trim();
    const requestedOwnerId = String(form.get("ownerId") || "").trim() || undefined;
    if (!(file instanceof File) || !kinds.has(kind as FileKind)) return NextResponse.json({ error: "Choose a supported file and document type." }, { status: 400 });
    const ownerId = recordOwnerId(session!.user!.id, member.role, requestedOwnerId);
    await requireWorkspaceOwner(workspaceId, ownerId);
    const name = safeFileName(file.name);
    const bytes = new Uint8Array(await file.arrayBuffer());
    let format: Awaited<ReturnType<typeof validateDocument>>;
    try { format = await validateDocument(bytes, name, file.type); } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Invalid file." }, { status: 400 }); }
    if (existingId && kind !== FileKind.RESUME) return NextResponse.json({ error: "Only resumes can have tracked versions." }, { status: 400 });
    const current = existingId ? await db.document.findFirst({ where: { id: existingId, workspaceId, ownerId, type: FileKind.RESUME } }) : null;
    if (existingId && !current) throw new WorkspaceAccessError(404, "Document not found.");
    const key = `${workspaceId}/${ownerId}/${randomUUID()}${format.extension}`;
    await putDocument(key, bytes, format.mimeType); uploadedKey = key;
    const document = await db.$transaction(async (tx) => {
      if (current) {
        const nextVersion = await tx.resumeVersion.count({ where: { documentId: current.id } }) + 1;
        const updated = await tx.document.update({ where: { id: current.id }, data: { fileName: name, storageKey: key, mimeType: format.mimeType, sizeBytes: bytes.byteLength }, select: { id: true, ownerId: true, type: true, fileName: true, mimeType: true, sizeBytes: true, createdAt: true } });
        await tx.resumeVersion.create({ data: { documentId: current.id, version: nextVersion, label: name, storageKey: key, fileName: name, mimeType: format.mimeType, sizeBytes: bytes.byteLength } });
        return updated;
      }
      const created = await tx.document.create({ data: { workspaceId, ownerId, type: kind as FileKind, fileName: name, storageKey: key, mimeType: format.mimeType, sizeBytes: bytes.byteLength }, select: { id: true, ownerId: true, type: true, fileName: true, mimeType: true, sizeBytes: true, createdAt: true } });
      if (created.type === FileKind.RESUME) await tx.resumeVersion.create({ data: { documentId: created.id, version: 1, label: name, storageKey: key, fileName: name, mimeType: format.mimeType, sizeBytes: bytes.byteLength } });
      return created;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    uploadedKey = undefined;
    await requestRagSourceIndex({ workspaceId, type: "DOCUMENT", sourceId: document.id });
    return NextResponse.json({ document }, { status: 201 });
  } catch (error) {
    if (uploadedKey) try { await deleteDocument(uploadedKey); } catch { /* A later storage reconciliation can remove an orphan. */ }
    if (error instanceof StorageConfigurationError) return NextResponse.json({ error: error.message, code: "STORAGE_UNAVAILABLE" }, { status: 503 });
    return accessErrorResponse(error);
  }
}
