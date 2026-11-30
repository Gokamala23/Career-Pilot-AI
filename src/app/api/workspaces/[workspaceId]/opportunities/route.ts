import { ApplicationStage, Prisma, WorkspaceRole } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/server/auth";
import { requestRagSourceIndex } from "@/inngest/events";
import { db } from "@/server/db";
import { accessErrorResponse, assertWorkspaceRecordLinks, requireWorkspaceMembership } from "@/server/tenancy";
import { opportunityInputSchema, validateOpportunityInput } from "@/server/opportunity-input";

const querySchema = z.object({ q: z.string().trim().max(100).optional(), company: z.string().trim().max(100).optional(), stage: z.nativeEnum(ApplicationStage).optional(), saved: z.enum(["true", "false"]).optional(), location: z.string().trim().max(100).optional() });
type Context = { params: Promise<{ workspaceId: string }> };

export async function GET(request: Request, { params }: Context) {
  try {
    const session = await auth();
    const { workspaceId } = await params;
    const membership = await requireWorkspaceMembership(session?.user?.id, workspaceId);
    const parsed = querySchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
    if (!parsed.success) return NextResponse.json({ error: "Invalid search filters." }, { status: 400 });
    const { q, company, stage, saved, location } = parsed.data;
    const applicationFilter: Prisma.ApplicationWhereInput = {
      ...(membership.role === WorkspaceRole.SEEKER ? { ownerId: session!.user!.id } : {}),
      ...(stage ? { stage } : {}), ...(saved ? { isSaved: saved === "true" } : {}),
    };
    const search = q ? [
      { title: { contains: q, mode: "insensitive" as const } },
      { rawInput: { contains: q, mode: "insensitive" as const } },
      { sourceUrl: { contains: q, mode: "insensitive" as const } },
      { company: { is: { name: { contains: q, mode: "insensitive" as const } } } },
    ] : undefined;
    const opportunities = await db.jobOpportunity.findMany({
      where: { workspaceId, ...(company ? { company: { is: { name: { contains: company, mode: "insensitive" } } } } : {}), ...(location ? { location: { contains: location, mode: "insensitive" } } : {}), ...(search ? { OR: search } : {}), application: { is: applicationFilter } },
      include: { company: { select: { id: true, name: true } }, application: { select: { id: true, stage: true, isSaved: true, fitScore: true, ownerId: true, createdAt: true } } },
      orderBy: { createdAt: "desc" }, take: 100,
    });
    return NextResponse.json({ opportunities });
  } catch (error) { return accessErrorResponse(error); }
}

export async function POST(request: Request, { params }: Context) {
  try {
    const session = await auth();
    const { workspaceId } = await params;
    const membership = await requireWorkspaceMembership(session?.user?.id, workspaceId);
    let body: unknown;
    try { body = await request.json(); } catch { return NextResponse.json({ error: "Enter valid job details." }, { status: 400 }); }
    const parsed = opportunityInputSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Add a title and a valid job URL or description." }, { status: 400 });
    const validationError = validateOpportunityInput(parsed.data);
    if (validationError) return NextResponse.json({ error: validationError }, { status: 400 });
    const companyName = parsed.data.company.trim();
    const company = companyName ? await db.company.findFirst({ where: { workspaceId, name: { equals: companyName, mode: "insensitive" } }, select: { id: true } }) : null;
    if (company) await assertWorkspaceRecordLinks(workspaceId, { companyId: company.id }, session!.user!.id, membership.role);
    if (parsed.data.sourceUrl && await db.jobOpportunity.findFirst({ where: { workspaceId, sourceUrl: parsed.data.sourceUrl }, select: { id: true } })) return NextResponse.json({ error: "That job URL is already in this workspace. Open the saved opportunity or use another URL." }, { status: 409 });
    const result = await db.$transaction(async (tx) => {
      const linkedCompany = company ?? (companyName ? await tx.company.create({ data: { workspaceId, name: companyName }, select: { id: true } }) : null);
      const opportunity = await tx.jobOpportunity.create({ data: { workspaceId, title: parsed.data.title, companyId: linkedCompany?.id, location: parsed.data.location || null, sourceUrl: parsed.data.sourceUrl || null, rawInput: parsed.data.description || parsed.data.sourceUrl }, select: { id: true, workspaceId: true, title: true, location: true, sourceUrl: true, rawInput: true, createdAt: true, companyId: true } });
      const application = await tx.application.create({ data: { workspaceId, ownerId: session!.user!.id, opportunityId: opportunity.id, stage: ApplicationStage.CAPTURED }, select: { id: true, stage: true, isSaved: true, ownerId: true } });
      return { ...opportunity, company: linkedCompany ? { id: linkedCompany.id, name: companyName || (await tx.company.findUniqueOrThrow({ where: { id: linkedCompany.id }, select: { name: true } })).name } : null, application };
    });
    await requestRagSourceIndex({ workspaceId, type: "JOB_OPPORTUNITY", sourceId: result.id });
    return NextResponse.json({ opportunity: result }, { status: 201 });
  } catch (error) { return accessErrorResponse(error); }
}
