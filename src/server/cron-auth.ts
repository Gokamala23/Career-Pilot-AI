import { timingSafeEqual } from "node:crypto";

export function isValidCronAuthorization(authorization: string | null, secret: string) {
  if (!authorization || !secret) return false;
  const prefix = "Bearer ";
  if (!authorization.startsWith(prefix)) return false;
  const supplied = Buffer.from(authorization.slice(prefix.length));
  const expected = Buffer.from(secret);
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}
