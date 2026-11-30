import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/server/db";
import { sendPasswordResetEmail } from "@/server/email";

const inputSchema = z.object({ email: z.string().trim().email().max(254) });
const genericMessage = "If an account exists for that email, we’ll send instructions to reset its password.";

export async function POST(request: Request) {
  let body: unknown;
  try { body = await request.json(); }
  catch { return NextResponse.json({ message: genericMessage }, { status: 200 }); }
  const parsed = inputSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ message: genericMessage }, { status: 200 });

  const user = await db.user.findUnique({ where: { email: parsed.data.email.toLowerCase() }, select: { id: true, email: true, name: true } });
  if (!user) return NextResponse.json({ message: genericMessage }, { status: 200 });

  const token = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000);
  await db.$transaction([
    db.passwordResetToken.updateMany({ where: { userId: user.id, usedAt: null }, data: { usedAt: new Date() } }),
    db.passwordResetToken.create({ data: { userId: user.id, tokenHash, expiresAt } }),
  ]);

  const resetUrl = new URL("/reset-password", process.env.AUTH_URL || request.url);
  resetUrl.searchParams.set("token", token);
  try {
    const sent = await sendPasswordResetEmail({ email: user.email, name: user.name, resetUrl: resetUrl.toString() });
    return NextResponse.json({ message: genericMessage, ...(!sent && process.env.NODE_ENV !== "production" ? { developmentResetUrl: resetUrl.toString() } : {}) });
  } catch {
    return NextResponse.json({ message: genericMessage });
  }
}
