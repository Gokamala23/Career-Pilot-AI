import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

let configuredLimiter: Ratelimit | undefined;
const localWindows = new Map<string, { count: number; resetAt: number }>();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_LOCAL_REQUESTS = 20;

export async function checkAiRateLimit(identifier: string) {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) {
    configuredLimiter ??= new Ratelimit({ redis: new Redis({ url, token }), limiter: Ratelimit.slidingWindow(20, "10 m"), prefix: "careerpilot:ai" });
    try {
      const result = await configuredLimiter.limit(identifier);
      return { allowed: result.success, resetAt: result.reset, configured: true };
    } catch {
      return { allowed: false, resetAt: Date.now() + 60_000, configured: false };
    }
  }
  if (process.env.NODE_ENV === "production") return { allowed: false, resetAt: Date.now() + 60_000, configured: false };
  const now = Date.now();
  const current = localWindows.get(identifier);
  if (!current || current.resetAt <= now) {
    localWindows.set(identifier, { count: 1, resetAt: now + WINDOW_MS });
    return { allowed: true, resetAt: now + WINDOW_MS, configured: true };
  }
  if (current.count >= MAX_LOCAL_REQUESTS) return { allowed: false, resetAt: current.resetAt, configured: true };
  current.count += 1;
  return { allowed: true, resetAt: current.resetAt, configured: true };
}
