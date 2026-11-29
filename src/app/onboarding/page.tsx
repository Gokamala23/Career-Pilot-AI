import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/server/auth";

export default async function OnboardingPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  return <main className="auth-page"><Link className="brand" href="/">Career<span>Pilot</span><i>AI</i></Link><section className="auth-card"><div className="eyebrow"><span className="status-dot" /> ACCOUNT READY</div><h1>Welcome, {session.user.name?.split(" ")[0] || "there"}.</h1><p>Your account is ready. Candidate profile and workspace setup are the next part of your CareerPilot setup.</p><div className="auth-placeholder"><span>✳</span><b>Your search starts with a little context.</b><small>When you add your roles and skills, CareerPilot can help organize the next steps.</small></div><Link className="button button-primary auth-submit" href="/dashboard">Continue to preview <span>→</span></Link></section><footer className="auth-footer">A calmer way to move your career forward.</footer></main>;
}
