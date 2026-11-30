import { notFound, redirect } from "next/navigation";
import { WorkspaceAnalytics } from "@/components/workspace-analytics";
import { auth } from "@/server/auth";
import { db } from "@/server/db";

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<{ workspace?: string }> }) {
  const [session, search] = await Promise.all([auth(), searchParams]);
  if (!session?.user?.id) redirect("/login?callbackUrl=%2Fdashboard%2Fanalytics");
  const memberships = await db.membership.findMany({ where: { userId: session.user.id }, include: { workspace: true }, orderBy: { createdAt: "asc" } });
  if (!memberships.length) redirect("/onboarding");
  const membership = memberships.find((item) => item.workspaceId === search.workspace) ?? (!search.workspace ? memberships[0] : undefined);
  if (!membership) notFound();
  return <div className="dashboard-page records-page analytics-page"><section className="pipeline-page-heading"><div><div className="eyebrow"><span className="status-dot" /> JOB SEARCH INSIGHTS</div><h1 className="dashboard-title">See the shape of your <em>progress.</em></h1><p className="dashboard-intro">Review your funnel, time between decisions, and workspace service health.</p></div><span className="panel-kicker">{membership.workspace.name.toUpperCase()}</span></section><WorkspaceAnalytics workspaceId={membership.workspaceId} /></div>;
}
