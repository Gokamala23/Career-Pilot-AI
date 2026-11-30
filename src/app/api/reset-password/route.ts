import { createHash } from "node:crypto";
import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/server/db";

const inputSchema = z.object({ token: z.string().min(20).max(128), password: z.string().min(8).max(128) });

export async function POST(request: Request) {
  let body: unknown;
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: "This reset link is invalid or expired." }, { status: 400 }); }
  const parsed = inputSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Choose a password with at least 8 characters and use a valid reset link." }, { status: 400 });

  const tokenHash = createHash("sha256").update(parsed.data.token).digest("hex");
  const reset = await db.passwordResetToken.findUnique({ where: { tokenHash }, select: { id: true, userId: true, expiresAt: true, usedAt: true } });
  if (!reset || reset.usedAt || reset.expiresAt <= new Date()) return NextResponse.json({ error: "This reset link is invalid or expired." }, { status: 400 });

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  try {
    await db.$transaction(async (transaction) => {
      const consumed = await transaction.passwordResetToken.updateMany({ where: { id: reset.id, usedAt: null, expiresAt: { gt: new Date() } }, data: { usedAt: new Date() } });
      if (consumed.count !== 1) throw new Error("Reset token already consumed.");
      await transaction.user.update({ where: { id: reset.userId }, data: { passwordHash } });
    });
    return NextResponse.json({ message: "Your password has been reset. You can sign in now." });
  } catch {
    return NextResponse.json({ error: "This reset link is invalid or expired." }, { status: 400 });
  }
}
