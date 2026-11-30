import { ApplicationStage, AiState, WorkspaceRole } from "@prisma/client";
import { NextResponse } from "next/server";
import { auth } from "@/server/auth";
import { db } from "@/server/db";
import { calculateStageDurations, calculateVelocity, nearestRankPercentile, percentage } from "@/server/analytics-metrics";
import { accessErrorResponse, requireWorkspaceMembership } from "@/server/tenancy";

type Context = { params: Promise<{ workspaceId: string }> };
const allowedRanges = [30, 90, 180, 365] as const;

export async function GET(request: Request, { params }: Context) {
  try {
    const session = await auth(); const { workspaceId } = await params;
    const member = await requireWorkspaceMembership(session?.user?.id, workspaceId);
    const parsedRange = Number(new URL(request.url).searchParams.get("range") || 90);
    const rangeDays = allowedRanges.includes(parsedRange as typeof allowedRanges[number]) ? parsedRange : 90;
    const since = new Date(Date.now() - rangeDays * 86_400_000);
    const ownerScope = member.role === WorkspaceRole.SEEKER ? { ownerId: session!.user!.id } : {};
    const elevated = member.role !== WorkspaceRole.SEEKER;
    const [applications, aiRuns, knowledgeSources, members] = await Promise.all([
      db.application.findMany({ where: { workspaceId, ...ownerScope, createdAt: { gte: since } }, select: { id: true, ownerId: true, stage: true, createdAt: true, lastStageAt: true, appliedAt: true, decisions: { select: { fromStage: true, toStage: true, createdAt: true }, orderBy: { createdAt: "asc" } } }, orderBy: { createdAt: "asc" } }),
      db.aiRun.findMany({ where: { workspaceId, createdAt: { gte: since }, ...(elevated ? {} : { userId: session!.user!.id }) }, select: { status: true, latencyMs: true } }),
      db.knowledgeSource.findMany({ where: { workspaceId, ...(elevated ? {} : { ownerId: session!.user!.id }) }, select: { indexStatus: true } }),
      db.membership.count({ where: { workspaceId } }),
    ]);
    const stages = Object.values(ApplicationStage);
    const funnel = stages.map((stage) => ({ stage: stage.replace(/_/g, " "), count: applications.filter((app) => app.stage === stage).length }));
    const appliedSet = new Set(applications.filter((app) => app.appliedAt !== null).map((app) => app.id));
    const respondedStages = new Set<ApplicationStage>([ApplicationStage.INTERVIEWING, ApplicationStage.OFFER, ApplicationStage.ACCEPTED, ApplicationStage.REJECTED]);
    const interviewStages = new Set<ApplicationStage>([ApplicationStage.INTERVIEWING, ApplicationStage.OFFER, ApplicationStage.ACCEPTED]);
    const offerStages = new Set<ApplicationStage>([ApplicationStage.OFFER, ApplicationStage.ACCEPTED]);
    const respondedSet = new Set(applications.filter((app) => app.appliedAt !== null && respondedStages.has(app.stage)).map((app) => app.id));
    const interviewedSet = new Set(applications.filter((app) => app.appliedAt !== null && interviewStages.has(app.stage)).map((app) => app.id));
    const offersSet = new Set(applications.filter((app) => app.appliedAt !== null && offerStages.has(app.stage)).map((app) => app.id));
    const acceptedSet = new Set(applications.filter((app) => app.appliedAt !== null && app.stage === ApplicationStage.ACCEPTED).map((app) => app.id));
    const completedRuns = aiRuns.filter((run) => run.status === AiState.SUCCEEDED || run.status === AiState.FAILED);
    const latencyValues = aiRuns.flatMap((run) => run.latencyMs === null ? [] : [run.latencyMs]);
    const durations = calculateStageDurations(applications);
    const velocity = calculateVelocity(applications, rangeDays);
    return NextResponse.json({ rangeDays, funnel, rates: { total: applications.length, applied: appliedSet.size, responded: respondedSet.size, interviewing: interviewedSet.size, offers: offersSet.size, accepted: acceptedSet.size, responseRate: percentage(respondedSet.size, appliedSet.size), interviewRate: percentage(interviewedSet.size, appliedSet.size), offerRate: percentage(offersSet.size, appliedSet.size), acceptanceRate: percentage(acceptedSet.size, offersSet.size) }, stageDurations: durations, velocity, operations: { members, applications: applications.length, aiRuns: aiRuns.length, aiSuccessRate: percentage(completedRuns.filter((run) => run.status === AiState.SUCCEEDED).length, completedRuns.length), aiP95LatencyMs: nearestRankPercentile(latencyValues, 95), indexedSources: knowledgeSources.filter((source) => source.indexStatus === "READY").length, failedSources: knowledgeSources.filter((source) => source.indexStatus === "FAILED").length } });
  } catch (error) { return accessErrorResponse(error); }
}
