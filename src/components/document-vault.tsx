"use client";

import { FileKind } from "@prisma/client";
import { FormEvent, useState } from "react";

type ResumeVersion = { id: string; version: number; label: string | null; fileName: string | null; sizeBytes: number | null; createdAt: string };
type DocumentRecord = { id: string; ownerId: string; type: FileKind; fileName: string; mimeType: string; sizeBytes: number; createdAt: string; resumeVersions: ResumeVersion[] };
const labels: Record<FileKind, string> = { RESUME: "Resume", COVER_LETTER: "Cover letter", CERTIFICATE: "Certificate", PORTFOLIO: "Portfolio", OFFER_LETTER: "Offer letter", OTHER: "Other" };
const formatSize = (size: number) => size < 1024 * 1024 ? `${Math.max(1, Math.round(size / 1024))} KB` : `${(size / (1024 * 1024)).toFixed(1)} MB`;

export function DocumentVault({ workspaceId, documents: initial }: { workspaceId: string; documents: DocumentRecord[] }) {
  const [documents, setDocuments] = useState(initial);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setBusy(true);
    const form = event.currentTarget; const data = new FormData(form);
    try {
      const response = await fetch(`/api/workspaces/${workspaceId}/documents`, { method: "POST", body: data });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Upload failed.");
      const refreshed = await fetch(`/api/workspaces/${workspaceId}/documents`);
      const listed = await refreshed.json(); setDocuments(listed.documents); form.reset();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Upload failed."); }
    finally { setBusy(false); }
  }
  async function download(document: DocumentRecord, versionId?: string) {
    setError("");
    try {
      const query = versionId ? `?versionId=${encodeURIComponent(versionId)}` : "";
      const response = await fetch(`/api/workspaces/${workspaceId}/documents/${document.id}/download${query}`);
      const result = await response.json(); if (!response.ok) throw new Error(result.error || "Download failed.");
      window.location.assign(result.url);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Download failed."); }
  }
  async function remove(document: DocumentRecord) {
    if (!window.confirm(`Delete ${document.fileName} and its resume versions?`)) return;
    setError("");
    try {
      const response = await fetch(`/api/workspaces/${workspaceId}/documents/${document.id}`, { method: "DELETE" });
      const result = await response.json(); if (!response.ok) throw new Error(result.error || "Delete failed.");
      setDocuments((current) => current.filter((item) => item.id !== document.id));
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Delete failed."); }
  }
  return <div className="records-layout"><section className="panel profile-panel"><div className="panel-heading"><div><span className="panel-kicker">ADD TO YOUR VAULT</span><h2>Upload a document</h2></div></div><form className="document-upload-form" onSubmit={upload}><label>File<input name="file" type="file" accept=".pdf,.docx,.txt,.png,.jpg,.jpeg" required /></label><label>Document type<select name="type" defaultValue="RESUME">{Object.entries(labels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label><label>Track as a new resume version<select name="documentId" defaultValue=""><option value="">Create a new document</option>{documents.filter((doc) => doc.type === FileKind.RESUME).map((doc) => <option value={doc.id} key={doc.id}>{doc.fileName}</option>)}</select></label><button className="button button-primary auth-submit" disabled={busy}>{busy ? "Uploading…" : "Upload document"}<span>→</span></button><p className="form-hint">PDF, DOCX, TXT, PNG, or JPEG · up to 10 MB</p></form>{error && <p className="form-error" role="alert">{error}</p>}</section>
    <section className="panel schedule-panel"><div className="panel-heading"><div><span className="panel-kicker">SAVED FILES</span><h2>Your documents</h2></div><span className="panel-kicker">{documents.length} FILES</span></div>{documents.length ? <div className="document-list">{documents.map((doc) => <article className="document-card" key={doc.id}><div className="document-card-main"><span className="document-file-mark">▤</span><div><b>{doc.fileName}</b><small>{labels[doc.type]} · {formatSize(doc.sizeBytes)} · {new Date(doc.createdAt).toLocaleDateString()}</small></div></div><div className="document-actions"><button type="button" className="button button-primary" onClick={() => void download(doc)}>Download</button><button type="button" className="text-button" onClick={() => void remove(doc)}>Delete</button></div>{doc.resumeVersions.length > 1 && <details className="resume-version-list"><summary>{doc.resumeVersions.length} resume versions</summary>{doc.resumeVersions.map((version) => <div className="resume-version-row" key={version.id}><span>v{version.version} · {version.fileName || version.label || "Resume"} · {new Date(version.createdAt).toLocaleDateString()}</span><button type="button" className="text-button" onClick={() => void download(doc, version.id)}>Download version</button></div>)}</details>}</article>)}</div> : <p className="records-empty-copy">Your document vault is empty. Upload a resume or another career document to get started.</p>}</section></div>;
}
