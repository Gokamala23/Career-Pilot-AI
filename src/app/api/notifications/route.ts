import { auth } from "@/server/auth";
import { db } from "@/server/db";
import { NextResponse } from "next/server";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const [notifications, unreadCount] = await Promise.all([
    db.notification.findMany({ where: { userId: session.user.id }, include: { workspace: { select: { name: true } } }, orderBy: { createdAt: "desc" }, take: 50 }),
    db.notification.count({ where: { userId: session.user.id, readAt: null } }),
  ]);
  return NextResponse.json({ notifications, unreadCount });
}
