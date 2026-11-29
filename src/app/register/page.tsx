import Link from "next/link";

export default function RegisterPage() {
  return <main className="auth-page"><Link className="brand" href="/">Career<span>Pilot</span><i>AI</i></Link><section className="auth-card"><div className="eyebrow"><span className="status-dot" /> START WITH A CLEAR PLAN</div><h1>Make room for what’s next.</h1><p>Create your candidate workspace and keep the important parts of your search together.</p><div className="auth-placeholder"><span>✳</span><b>Account creation is coming next.</b><small>Registration and workspace setup are tracked in the authentication issue.</small></div><Link className="text-link" href="/login">Already have an account? Sign in <span>→</span></Link></section><footer className="auth-footer">Your next step, at your own pace.</footer></main>;
}
