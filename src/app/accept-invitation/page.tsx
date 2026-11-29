import Link from "next/link";
import { redirect } from "next/navigation";
import { AcceptInvitationForm } from "./accept-invitation-form";
import { auth } from "@/server/auth";

export default async function AcceptInvitationPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const [{ token }, session] = await Promise.all([searchParams, auth()]);
  if (!token || token.length > 128) return <main className="auth-page"><section className="auth-card"><h1>Invitation unavailable</h1><p>This link may have expired or already been used. Ask a workspace owner for a new invitation.</p></section></main>;
  const callbackUrl = `/accept-invitation?token=${token}`;
  if (!session?.user?.id) return <main className="auth-page"><Link className="brand" href="/">Career<span>Pilot</span><i>AI</i></Link><section className="auth-card"><div className="eyebrow"><span className="status-dot" /> WORKSPACE INVITATION</div><h1>Join your team.</h1><p>Sign in or create an account with the email address this invitation was sent to.</p><Link className="button button-primary auth-submit" href={`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`}>Sign in <span>→</span></Link><p className="auth-switch">New to CareerPilot? <Link href={`/register?callbackUrl=${encodeURIComponent(callbackUrl)}`}>Create an account</Link></p></section><footer className="auth-footer">A calmer way to move your career forward.</footer></main>;
  return <main className="auth-page"><Link className="brand" href="/">Career<span>Pilot</span><i>AI</i></Link><section className="auth-card"><div className="eyebrow"><span className="status-dot" /> WORKSPACE INVITATION</div><h1>Join your team.</h1><p>You’re signed in as {session.user.email}. Accept the invitation to add this workspace to your account.</p><AcceptInvitationForm token={token} /></section><footer className="auth-footer">A calmer way to move your career forward.</footer></main>;
}
