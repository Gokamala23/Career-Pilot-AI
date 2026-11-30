import { ApplicationStage, NoticeKind, TaskStatus, InterviewResult } from "@prisma/client";
import { NextResponse } from "next/server";
import { db } from "@/server/db";
import { isValidCronAuthorization } from "@/server/cron-auth";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ error: "Cron is not configured." }, { status: 503 });
  if (!isValidCronAuthorization(request.headers.get("authorization"), secret)) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const now = new Date();
  try {
    const staleThreshold = new Date(now.getTime() - 14 * 86_400_000);
    const interviewStart = new Date(now.getTime() + 24 * 3_600_000);
    const interviewEnd = new Date(now.getTime() + 48 * 3_600_000);
    const taskEnd = new Date(now.getTime() + 24 * 3_600_000);
    const [staleApplications, upcomingInterviews, dueTasks] = await Promise.all([
      db.application.findMany({ where: { lastStageAt: { lt: staleThreshold }, stage: { notIn: [ApplicationStage.ACCEPTED, ApplicationStage.REJECTED, ApplicationStage.WITHDRAWN, ApplicationStage.ARCHIVED] } }, include: { opportunity: { select: { title: true, company: { select: { name: true } } } } } }),
      db.interview.findMany({ where: { scheduledAt: { gte: interviewStart, lte: interviewEnd }, outcome: InterviewResult.PENDING, application: { is: { stage: { not: ApplicationStage.ARCHIVED } } } }, include: { application: { include: { opportunity: { include: { company: { select: { name: true } } } } } } } }),
      db.task.findMany({ where: { dueAt: { gte: now, lte: taskEnd }, status: { in: [TaskStatus.OPEN, TaskStatus.IN_PROGRESS] }, OR: [{ applicationId: null }, { application: { is: { stage: { not: ApplicationStage.ARCHIVED } } } }] }, include: { application: { include: { opportunity: { select: { title: true, company: { select: { name: true } } } } } } } }),
    ]);
    const stale = staleApplications.map((app) => ({ workspaceId: app.workspaceId, userId: app.ownerId, dedupeKey: `stale:${app.id}:${app.lastStageAt.toISOString()}`, type: NoticeKind.APPLICATION_STALE, title: `Application stale: ${app.opportunity.title || "Untitled"} [${app.id}]`, body: `No stage change in 14+ days for ${app.opportunity.company?.name || "Unknown company"}` }));
    const interviews = upcomingInterviews.map((interview) => ({ workspaceId: interview.workspaceId, userId: interview.application.ownerId, dedupeKey: `interview:${interview.id}:${interview.scheduledAt.toISOString()}`, type: NoticeKind.INTERVIEW_UPCOMING, title: `Interview coming up: ${interview.type.replace(/_/g, " ")} [${interview.id}]`, body: `${interview.application.opportunity.title || "Untitled"} at ${interview.application.opportunity.company?.name || "Unknown company"} on ${interview.scheduledAt.toISOString()}` }));
    const tasks = dueTasks.map((task) => ({ workspaceId: task.workspaceId, userId: task.ownerId, dedupeKey: `task:${task.id}:${task.dueAt!.toISOString()}`, type: NoticeKind.TASK_DUE, title: `Task due soon: ${task.title} [${task.id}]`, body: `Due by ${task.dueAt!.toISOString()}${task.application?.opportunity ? ` · ${task.application.opportunity.title || "Untitled role"}` : ""}` }));
    const [staleResult, interviewResult, taskResult] = await Promise.all([
      stale.length ? db.notification.createMany({ data: stale, skipDuplicates: true }) : Promise.resolve({ count: 0 }),
      interviews.length ? db.notification.createMany({ data: interviews, skipDuplicates: true }) : Promise.resolve({ count: 0 }),
      tasks.length ? db.notification.createMany({ data: tasks, skipDuplicates: true }) : Promise.resolve({ count: 0 }),
    ]);
    return NextResponse.json({ ok: true, created: { stale: staleResult.count, interviews: interviewResult.count, tasks: taskResult.count } });
  } catch {
    return NextResponse.json({ error: "Notification generation failed." }, { status: 500 });
  }
}
