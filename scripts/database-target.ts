const DEFAULT_LOCAL_URL = "postgresql://careerpilot:careerpilot_dev@localhost:5434/careerpilot?schema=public";

function isLoopback(host: string): boolean {
  const value = host.replace(/^\[(.*)\]$/, "$1").toLowerCase();
  if (value === "localhost" || value === "::1") return true;
  const parts = value.split(".");
  return parts.length === 4 && parts[0] === "127" && parts.every((part) => /^\d{1,3}$/.test(part) && Number(part) <= 255);
}

export function resolveLocalDatabaseUrl(env: NodeJS.ProcessEnv = process.env): string {
  const target = env.LOCAL_DATABASE_URL?.trim() || env.DATABASE_URL?.trim() || DEFAULT_LOCAL_URL;
  let parsed: URL;
  try { parsed = new URL(target); }
  catch { throw new Error("Local database command stopped: DATABASE_URL is invalid."); }
  if (!["postgres:", "postgresql:"].includes(parsed.protocol)) {
    throw new Error("Local database command stopped: only PostgreSQL URLs are accepted.");
  }
  if (!isLoopback(parsed.hostname)) {
    throw new Error(`Local database command stopped: refusing non-loopback database host '${parsed.hostname}'.`);
  }
  if (parsed.pathname.replace(/^\/+/, "").length === 0) {
    throw new Error("Local database command stopped: database name is missing.");
  }
  return target;
}
