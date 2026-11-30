import { WorkspaceRole } from "@prisma/client";
import { notFound, redirect } from "next/navigation";
import { ContactManager } from "@/components/contact-manager";
import { auth } from "@/server/auth";
import { db } from "@/server/db";

export default async function ContactsPage({ searchParams }: { searchParams: Promise<{ workspace?: string }> }) {
  const [session, search] = await Promise.all([auth(), searchParams]);
  if (!session?.user?.id) redirect("/login?callbackUrl=%2Fdashboard%2Fcontacts");
  const memberships = await db.membership.findMany({ where: { userId: session.user.id }, include: { workspace: true }, orderBy: { createdAt: "asc" } });
  if (!memberships.length) redirect("/onboarding");
  const membership = memberships.find((item) => item.workspaceId === search.workspace) ?? (!search.workspace ? memberships[0] : undefined);
  if (!membership) notFound();
  const ownerWhere = membership.role === WorkspaceRole.SEEKER ? { ownerId: session.user.id } : {};
  const [contacts, applications] = await Promise.all([
    db.contact.findMany({ where: { workspaceId: membership.workspaceId, ...ownerWhere }, include: { company: { select: { name: true } } }, orderBy: { name: "asc" }, take: 200 }),
    db.application.findMany({ where: { workspaceId: membership.workspaceId, ...ownerWhere }, include: { opportunity: { select: { title: true } } }, orderBy: { updatedAt: "desc" }, take: 200 }),
  ]);
  return <div className="dashboard-page records-page"><section className="pipeline-page-heading"><div><div className="eyebrow"><span className="status-dot" /> RELATIONSHIPS</div><h1 className="dashboard-title">Good conversations <em>matter.</em></h1><p className="dashboard-intro">Keep the people, context, and follow-up drafts connected to your search.</p></div><span className="panel-kicker">{membership.workspace.name.toUpperCase()}</span></section><ContactManager workspaceId={membership.workspaceId} contacts={contacts} applications={applications.map(({ id, opportunity }) => ({ id, title: opportunity.title || "Untitled role" }))} /></div>;
}
