import { WorkspaceRole } from "@prisma/client";
import { notFound, redirect } from "next/navigation";
import { DocumentVault } from "@/components/document-vault";
import { auth } from "@/server/auth";
import { db } from "@/server/db";

export default async function DocumentsPage({ searchParams }: { searchParams: Promise<{ workspace?: string }> }) {
  const [session, search] = await Promise.all([auth(), searchParams]);
  if (!session?.user?.id) redirect("/login?callbackUrl=%2Fdashboard%2Fdocuments");
  const memberships = await db.membership.findMany({ where: { userId: session.user.id }, include: { workspace: true }, orderBy: { createdAt: "asc" } });
  if (!memberships.length) redirect("/onboarding");
  const member = memberships.find((item) => item.workspaceId === search.workspace) ?? (!search.workspace ? memberships[0] : undefined);
  if (!member) notFound();
  const docs = await db.document.findMany({ where: { workspaceId: member.workspaceId, ...(member.role === WorkspaceRole.SEEKER ? { ownerId: session.user.id } : {}) }, select: { id: true, ownerId: true, type: true, fileName: true, mimeType: true, sizeBytes: true, createdAt: true, resumeVersions: { select: { id: true, version: true, label: true, fileName: true, sizeBytes: true, createdAt: true }, orderBy: { version: "desc" } } }, orderBy: { createdAt: "desc" }, take: 200 });
  return <div className="dashboard-page records-page"><section className="pipeline-page-heading"><div><div className="eyebrow"><span className="status-dot" /> PRIVATE FILES</div><h1 className="dashboard-title">Your document <em>vault.</em></h1><p className="dashboard-intro">Keep resumes and career documents organized, with a history of each resume version.</p></div><span className="panel-kicker">{member.workspace.name.toUpperCase()}</span></section><DocumentVault workspaceId={member.workspaceId} documents={docs.map((doc) => ({ ...doc, createdAt: doc.createdAt.toISOString(), resumeVersions: doc.resumeVersions.map((version) => ({ ...version, createdAt: version.createdAt.toISOString() })) }))} /></div>;
}
