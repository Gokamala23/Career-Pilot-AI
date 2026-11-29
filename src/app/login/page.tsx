import Link from "next/link";

export default function LoginPage() {
  return <main className="auth-page"><Link className="brand" href="/">Career<span>Pilot</span><i>AI</i></Link><section className="auth-card"><div className="eyebrow"><span className="status-dot" /> YOUR NEXT CHAPTER</div><h1>Welcome back.</h1><p>The secure sign-in flow is being added in the authentication implementation.</p><div className="auth-placeholder"><span>✳</span><b>Your workspace is getting ready.</b><small>Account access will be available in the next implementation step.</small></div><Link className="text-link" href="/">← Back to CareerPilot</Link></section><footer className="auth-footer">A calmer way to move your career forward.</footer></main>;
}
