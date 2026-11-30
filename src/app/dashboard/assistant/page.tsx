import { notFound, redirect } from "next/navigation";
import { WorkspaceAssistant } from "@/components/workspace-assistant";
import { auth } from "@/server/auth";
import { db } from "@/server/db";

export default async function AssistantPage({ searchParams }: { searchParams: Promise<{ workspace?: string }> }) {
  const [session, search] = await Promise.all([auth(), searchParams]);
  if (!session?.user?.id) redirect("/login?callbackUrl=%2Fdashboard%2Fassistant");
  const memberships = await db.membership.findMany({ where: { userId: session.user.id }, include: { workspace: true }, orderBy: { createdAt: "asc" } });
  if (!memberships.length) redirect("/onboarding");
  const membership = memberships.find((item) => item.workspaceId === search.workspace) ?? (!search.workspace ? memberships[0] : undefined);
  if (!membership) notFound();
  return <div className="dashboard-page records-page assistant-page"><section className="pipeline-page-heading"><div><div className="eyebrow"><span className="status-dot" /> CAREERPILOT ASSISTANT</div><h1 className="dashboard-title">A little help with <em>what’s next.</em></h1><p className="dashboard-intro">Ask about your applications, interviews, contacts, and open tasks.</p></div><span className="panel-kicker">{membership.workspace.name.toUpperCase()}</span></section><WorkspaceAssistant workspaceId={membership.workspaceId} /></div>;
}
