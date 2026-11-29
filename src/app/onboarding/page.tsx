import Link from "next/link";
import { redirect } from "next/navigation";
import { CandidateProfileForm } from "@/components/candidate-profile-form";
import { auth } from "@/server/auth";
import { db } from "@/server/db";

export default async function OnboardingPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login?callbackUrl=%2Fonboarding");
  const profile = await db.candidateProfile.findUnique({ where: { userId: session.user.id } });
  const defaultWorkspaceName = session.user.name ? `${session.user.name.split(" ")[0]}’s career space` : "My career workspace";
  return <main className="auth-page"><Link className="brand" href="/">Career<span>Pilot</span><i>AI</i></Link><section className="auth-card onboarding-card"><div className="eyebrow"><span className="status-dot" /> YOUR CAREER WORKSPACE</div><h1>Let’s get started.</h1><p>Give CareerPilot a little context so your workspace can feel like yours.</p><CandidateProfileForm initialProfile={profile} mode="onboarding" defaultWorkspaceName={defaultWorkspaceName} /></section><footer className="auth-footer">A calmer way to move your career forward.</footer></main>;
}
