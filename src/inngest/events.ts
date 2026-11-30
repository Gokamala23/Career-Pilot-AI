import { randomUUID } from "node:crypto";
import { getRagConfig } from "@/server/rag/config";
import type { RagSourceLocator } from "@/server/rag/indexing";
import { inngest, ragSourceDeleted, ragSourceRequested, ragWorkspaceBackfillRequested } from "./client";

type Sender = Pick<typeof inngest, "send">;
class DeliveryTimeoutError extends Error {}
function timeoutMs() { const value = Number(process.env.INNGEST_PUBLISH_TIMEOUT_MS ?? 2000); return Number.isFinite(value) && value > 0 ? Math.min(value, 10000) : 2000; }
function sendWithTimeout(sender: Sender, events: Parameters<Sender["send"]>[0], ms: number) { return new Promise<Awaited<ReturnType<Sender["send"]>>>((resolve, reject) => { const timer = setTimeout(() => reject(new DeliveryTimeoutError(`Inngest delivery exceeded ${ms}ms`)), ms); sender.send(events).then((result) => { clearTimeout(timer); resolve(result); }, (error) => { clearTimeout(timer); reject(error); }); }); }
async function publish(events: Parameters<Sender["send"]>[0], sender: Sender = inngest, ms = timeoutMs()) {
  try { if (!getRagConfig().enabled) return { queued: false as const, reason: "disabled" as const }; }
  catch (error) { console.error("RAG configuration is invalid", error instanceof Error ? error.message : "Unknown error"); return { queued: false as const, reason: "configuration_invalid" as const }; }
  try { return { queued: true as const, ids: (await sendWithTimeout(sender, events, ms)).ids }; }
  catch (error) { console.error("RAG event delivery failed", error instanceof Error ? error.message : "Unknown error"); return { queued: false as const, reason: error instanceof DeliveryTimeoutError ? "delivery_timeout" as const : "delivery_failed" as const }; }
}
export function requestRagSourceIndex(locator: RagSourceLocator, sender?: Sender, ms?: number) { return publish(ragSourceRequested.create(locator, { id: randomUUID() }), sender, ms); }
export function requestRagSourceDeletion(locator: RagSourceLocator, sender?: Sender, ms?: number) { return publish(ragSourceDeleted.create(locator, { id: randomUUID() }), sender, ms); }
export function requestRagWorkspaceBackfill(data: { workspaceId: string; requestedBy: string }, sender?: Sender, ms?: number) { return publish(ragWorkspaceBackfillRequested.create(data, { id: randomUUID() }), sender, ms); }
export async function requestCandidateProfileIndex(input: { profileId: string; userId: string }, sender: Sender = inngest, ms = timeoutMs()) {
  try { if (!getRagConfig().enabled) return { queued: false as const, reason: "disabled" as const }; }
  catch (error) { console.error("RAG configuration is invalid", error instanceof Error ? error.message : "Unknown error"); return { queued: false as const, reason: "configuration_invalid" as const }; }
  try {
    const { db } = await import("@/server/db");
    const memberships = await db.membership.findMany({ where: { userId: input.userId }, select: { workspaceId: true }, orderBy: { workspaceId: "asc" }, take: 51 });
    const events = memberships.slice(0, 50).map(({ workspaceId }) => ragSourceRequested.create({ workspaceId, type: "CANDIDATE_PROFILE", sourceId: input.profileId }, { id: randomUUID() }));
    if (!events.length) return { queued: false as const, reason: "no_workspaces" as const };
    if (memberships.length > 50) console.warn("Candidate profile indexing event batch capped at 50 workspaces; workspace backfill can recover the remaining indexes.");
    return await publish(events, sender, ms);
  } catch (error) {
    console.error("Candidate profile indexing could not be scheduled", error instanceof Error ? error.message : "Unknown error");
    return { queued: false as const, reason: "delivery_failed" as const };
  }
}
