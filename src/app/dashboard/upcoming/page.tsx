import { TaskStatus, WorkspaceRole } from "@prisma/client";
import { notFound, redirect } from "next/navigation";
import { UpcomingManager } from "@/components/upcoming-manager";
import { auth } from "@/server/auth";
import { db } from "@/server/db";

export default async function UpcomingPage({ searchParams }: { searchParams: Promise<{ workspace?: string }> }) {
  const [session, search] = await Promise.all([auth(), searchParams]);
  if (!session?.user?.id) redirect("/login?callbackUrl=%2Fdashboard%2Fupcoming");
  const memberships = await db.membership.findMany({ where: { userId: session.user.id }, include: { workspace: true }, orderBy: { createdAt: "asc" } });
  if (!memberships.length) redirect("/onboarding");
  const membership = memberships.find((item) => item.workspaceId === search.workspace) ?? (!search.workspace ? memberships[0] : undefined);
  if (!membership) notFound();
  const ownerWhere = membership.role === WorkspaceRole.SEEKER ? { ownerId: session.user.id } : {};
  const now = new Date();
  const [applications, interviews, tasks] = await Promise.all([
    db.application.findMany({ where: { workspaceId: membership.workspaceId, ...ownerWhere }, include: { opportunity: { select: { title: true } } }, orderBy: { updatedAt: "desc" }, take: 200 }),
    db.interview.findMany({ where: { workspaceId: membership.workspaceId, scheduledAt: { gte: now }, outcome: { not: "CANCELLED" }, ...(membership.role === WorkspaceRole.SEEKER ? { application: { ownerId: session.user.id } } : {}) }, include: { application: { include: { opportunity: { include: { company: { select: { name: true } } } } } } }, orderBy: { scheduledAt: "asc" }, take: 300 }),
    db.task.findMany({ where: { workspaceId: membership.workspaceId, ...ownerWhere }, include: { application: { include: { opportunity: { select: { title: true } } } }, interview: { select: { scheduledAt: true } } }, orderBy: [{ dueAt: "asc" }, { createdAt: "desc" }], take: 300 }),
  ]);
  const applicationOptions = applications.map(({ id, opportunity }) => ({ id, title: opportunity.title || "Untitled role" }));
  const interviewOptions = interviews.map(({ id, scheduledAt, application }) => ({ id, title: application.opportunity.title || "Untitled role", scheduledAt: scheduledAt.toISOString() }));
  const current = now.getTime();
  const overdueTasks = tasks.filter((task) => task.status !== TaskStatus.DONE && task.status !== TaskStatus.CANCELLED && task.dueAt && task.dueAt.getTime() < current);
  const upcomingTasks = tasks.filter((task) => task.status !== TaskStatus.DONE && task.status !== TaskStatus.CANCELLED && (!task.dueAt || task.dueAt.getTime() >= current));
  return <div className="dashboard-page records-page"><section className="pipeline-page-heading"><div><div className="eyebrow"><span className="status-dot" /> NEXT STEPS</div><h1 className="dashboard-title">The next right <em>thing.</em></h1><p className="dashboard-intro">Keep interviews, reminders, and follow-up tasks in one place.</p></div><span className="panel-kicker">{membership.workspace.name.toUpperCase()}</span></section><UpcomingManager workspaceId={membership.workspaceId} applications={applicationOptions} interviewOptions={interviewOptions} interviews={interviews.map((interview) => ({ ...interview, scheduledAt: interview.scheduledAt.toISOString() }))} overdueTasks={overdueTasks.map((task) => ({ ...task, dueAt: task.dueAt?.toISOString() ?? null, createdAt: task.createdAt.toISOString(), interview: task.interview ? { scheduledAt: task.interview.scheduledAt.toISOString() } : null }))} upcomingTasks={upcomingTasks.map((task) => ({ ...task, dueAt: task.dueAt?.toISOString() ?? null, createdAt: task.createdAt.toISOString(), interview: task.interview ? { scheduledAt: task.interview.scheduledAt.toISOString() } : null }))} /></div>;
}
