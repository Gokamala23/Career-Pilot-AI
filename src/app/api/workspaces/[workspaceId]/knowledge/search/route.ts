import { WorkspaceRole } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/server/auth";
import { checkAiRateLimit } from "@/server/ai-rate-limit";
import { embedRagTexts } from "@/server/rag/embeddings";
import { getRagConfig } from "@/server/rag/config";
import { searchKnowledgeChunks } from "@/server/rag/repository";
import { accessErrorResponse, requireWorkspaceMembership } from "@/server/tenancy";

const inputSchema = z.object({ query: z.string().trim().min(1).max(6000), limit: z.number().int().min(1).max(20).optional(), minimumSimilarity: z.number().min(-1).max(1).optional() }).strict();
type Context = { params: Promise<{ workspaceId: string }> };
export async function POST(request: Request, { params }: Context) {
  try {
    const session = await auth(); const { workspaceId } = await params;
    const member = await requireWorkspaceMembership(session?.user?.id, workspaceId);
    if (!getRagConfig().enabled) return NextResponse.json({ error: "RAG retrieval is disabled.", code: "RAG_DISABLED" }, { status: 503 });
    const rateLimit = await checkAiRateLimit(`${workspaceId}:${session!.user!.id}:rag-search`);
    if (!rateLimit.configured) return NextResponse.json({ error: "AI search is not configured for this environment.", code: "RATE_LIMIT_UNAVAILABLE" }, { status: 503 });
    if (!rateLimit.allowed) return NextResponse.json({ error: "Too many AI search requests. Try again later.", code: "RATE_LIMITED" }, { status: 429, headers: { "Retry-After": String(Math.max(1, Math.ceil((rateLimit.resetAt - Date.now()) / 1000))) } });
    let body: unknown; try { body = await request.json(); } catch { return NextResponse.json({ error: "Enter a valid search query." }, { status: 400 }); }
    const parsed = inputSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Enter a query up to 6,000 characters and valid result settings." }, { status: 400 });
    const [embedding] = await embedRagTexts([parsed.data.query], "RETRIEVAL_QUERY");
    const results = await searchKnowledgeChunks({ workspaceId, userId: session!.user!.id, canAccessAllOwners: member.role !== WorkspaceRole.SEEKER }, embedding, { limit: parsed.data.limit, minimumSimilarity: parsed.data.minimumSimilarity });
    return NextResponse.json({ results });
  } catch (error) { return accessErrorResponse(error); }
}
