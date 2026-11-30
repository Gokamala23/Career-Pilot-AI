import { auth } from "@/server/auth";
import { db } from "@/server/db";
import { NextResponse } from "next/server";

type Context = { params: Promise<{ notificationId: string }> };
export async function PATCH(_request: Request, { params }: Context) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { notificationId } = await params;
  const result = await db.notification.updateMany({ where: { id: notificationId, userId: session.user.id, readAt: null }, data: { readAt: new Date() } });
  if (!result.count) return NextResponse.json({ error: "Notification not found." }, { status: 404 });
  return NextResponse.json({ read: true });
}
