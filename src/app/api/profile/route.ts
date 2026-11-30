import { NextResponse } from "next/server";
import { candidateProfileSchema, profileWriteData } from "@/server/candidate-profile";
import { auth } from "@/server/auth";
import { db } from "@/server/db";
import { requestCandidateProfileIndex } from "@/inngest/events";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const profile = await db.candidateProfile.findUnique({ where: { userId: session.user.id } });
  return NextResponse.json({ profile });
}

export async function PATCH(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Enter valid profile details." }, { status: 400 }); }
  const parsed = candidateProfileSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Add a headline, experience from 0 to 60 years, and valid skill details." }, { status: 400 });
  const profile = await db.candidateProfile.upsert({ where: { userId: session.user.id }, create: { userId: session.user.id, ...profileWriteData(parsed.data) }, update: profileWriteData(parsed.data) });
  await requestCandidateProfileIndex({ profileId: profile.id, userId: session.user.id });
  return NextResponse.json({ profile });
}
