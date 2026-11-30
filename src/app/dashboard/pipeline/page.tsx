import Link from "next/link";
import { ApplicationStage, Prisma, WorkspaceRole } from "@prisma/client";
import { notFound, redirect } from "next/navigation";
import { KanbanBoard, type PipelineOpportunity } from "@/components/kanban-board";
import { QuickCapture } from "@/components/quick-capture";
import { auth } from "@/server/auth";
import { db } from "@/server/db";
import { applicationStages, stageLabels } from "@/lib/application-stages";

type Search = Promise<{ q?: string; company?: string; stage?: string; saved?: string; location?: string; workspace?: string }>;

export default async function PipelinePage({ searchParams }: { searchParams: Search }) {
  const [session, search] = await Promise.all([auth(), searchParams]);
  if (!session?.user?.id) redirect("/login?callbackUrl=%2Fdashboard%2Fpipeline");
  const memberships = await db.membership.findMany({ where: { userId: session.user.id }, include: { workspace: true }, orderBy: { createdAt: "asc" } });
  if (!memberships.length) redirect("/onboarding");
  const membership = memberships.find((item) => item.workspaceId === search.workspace) ?? (!search.workspace ? memberships[0] : undefined);
  if (!membership) notFound();
  const q = search.q?.trim().slice(0, 100) || undefined;
  const company = search.company?.trim().slice(0, 100) || undefined;
  const location = search.location?.trim().slice(0, 100) || undefined;
  const stage = Object.values(ApplicationStage).includes(search.stage as ApplicationStage) ? search.stage as ApplicationStage : undefined;
  const saved = search.saved === "true" ? true : search.saved === "false" ? false : undefined;
  const applicationWhere: Prisma.ApplicationWhereInput = { ...(membership.role === WorkspaceRole.SEEKER ? { ownerId: session.user.id } : {}), ...(stage ? { stage } : {}), ...(saved === undefined ? {} : { isSaved: saved }) };
  const terms = q ? [{ title: { contains: q, mode: "insensitive" as const } }, { rawInput: { contains: q, mode: "insensitive" as const } }, { sourceUrl: { contains: q, mode: "insensitive" as const } }, { company: { is: { name: { contains: q, mode: "insensitive" as const } } } }] : undefined;
  const [records, resumeRecords] = await Promise.all([
    db.jobOpportunity.findMany({ where: { workspaceId: membership.workspaceId, ...(company ? { company: { is: { name: { contains: company, mode: "insensitive" } } } } : {}), ...(location ? { location: { contains: location, mode: "insensitive" } } : {}), ...(terms ? { OR: terms } : {}), application: { is: applicationWhere } }, include: { company: { select: { name: true } }, application: { select: { id: true, ownerId: true, stage: true, isSaved: true, fitScore: true, outcomeNotes: true, appliedAt: true, decisions: { orderBy: { createdAt: "desc" }, take: 20, select: { id: true, fromStage: true, toStage: true, note: true, createdAt: true } } } } }, orderBy: { createdAt: "desc" }, take: 100 }),
    db.document.findMany({ where: { workspaceId: membership.workspaceId, type: "RESUME", ...(membership.role === WorkspaceRole.SEEKER ? { ownerId: session.user.id } : {}) }, select: { id: true, ownerId: true, fileName: true }, orderBy: { createdAt: "desc" }, take: 100 }),
  ]);
  const opportunities: PipelineOpportunity[] = records.map((record) => ({ ...record, application: record.application ? { ...record.application, appliedAt: record.application.appliedAt?.toISOString() ?? null, decisions: record.application.decisions.map((decision) => ({ ...decision, createdAt: decision.createdAt.toISOString() })) } : null }));
  return <div className="dashboard-page pipeline-page"><section className="pipeline-page-heading"><div><div className="eyebrow"><span className="status-dot" /> YOUR OPPORTUNITY PIPELINE</div><h1 className="dashboard-title">Keep good roles <em>in view.</em></h1><p className="dashboard-intro">Move roles through ten stages, keep decision notes, and choose the next step when you’re ready.</p></div><QuickCapture workspaceId={membership.workspaceId} /></section>
    <form className="pipeline-filters" action="/dashboard/pipeline"><select aria-label="Workspace" name="workspace" defaultValue={membership.workspaceId}>{memberships.map(({ workspace }) => <option key={workspace.id} value={workspace.id}>{workspace.name}</option>)}</select><input aria-label="Search opportunities" name="q" defaultValue={search.q || ""} placeholder="Search titles or notes" maxLength={100} /><input aria-label="Filter by company" name="company" defaultValue={search.company || ""} placeholder="Company" maxLength={100} /><select aria-label="Filter by stage" name="stage" defaultValue={stage || ""}><option value="">All stages</option>{applicationStages.map((value) => <option key={value} value={value}>{stageLabels[value]}</option>)}</select><select aria-label="Filter saved roles" name="saved" defaultValue={search.saved || ""}><option value="">All roles</option><option value="true">Saved</option><option value="false">Not saved</option></select><input aria-label="Filter by location" name="location" defaultValue={search.location || ""} placeholder="Location" maxLength={100} /><button className="button button-secondary" type="submit">Filter</button><Link className="filter-reset" href={`/dashboard/pipeline?workspace=${membership.workspaceId}`}>Reset</Link></form>
    <div className="pipeline-results-heading"><div><span className="panel-kicker">{membership.workspace.name.toUpperCase()}</span><h2>{opportunities.length} {opportunities.length === 1 ? "opportunity" : "opportunities"}</h2></div></div>
    {opportunities.length ? <KanbanBoard workspaceId={membership.workspaceId} opportunities={opportunities} resumes={resumeRecords} /> : <section className="panel pipeline-empty"><span className="empty-state-mark">✳</span><h2>{q || company || stage || saved !== undefined || location ? "No roles match those filters" : "Your pipeline is ready"}</h2><p>{q || company || stage || saved !== undefined || location ? "Try a broader search or reset your filters." : "Capture a job URL or paste a description to keep the opportunity and its next step together."}</p>{q || company || stage || saved !== undefined || location ? <Link className="button button-secondary" href={`/dashboard/pipeline?workspace=${membership.workspaceId}`}>Reset filters</Link> : <QuickCapture workspaceId={membership.workspaceId} />}</section>}
  </div>;
}
