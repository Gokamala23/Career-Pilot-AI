"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [resetUrl, setResetUrl] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage(""); setResetUrl("");
    try {
      const response = await fetch("/api/forgot-password", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email }) });
      const payload = await response.json();
      setMessage(payload.message ?? "If an account exists for that email, we’ll send instructions to reset its password.");
      if (payload.developmentResetUrl) setResetUrl(payload.developmentResetUrl);
    } catch { setMessage("We couldn’t process that request. Please try again."); }
    finally { setBusy(false); }
  }

  return <main className="auth-page"><Link className="brand" href="/">Career<span>Pilot</span><i>AI</i></Link><section className="auth-card"><div className="eyebrow"><span className="status-dot" /> ACCOUNT RECOVERY</div><h1>Let’s get you back in.</h1><p>Enter the email address on your account and we’ll send reset instructions.</p><form className="auth-form" onSubmit={submit}><label htmlFor="forgot-email">Email address</label><input id="forgot-email" autoComplete="email" type="email" required maxLength={254} value={email} onChange={(event)=>setEmail(event.target.value)} />{message && <p className="form-message" role="status">{message}</p>}{resetUrl && <p className="dev-reset-link">Development link: <Link href={resetUrl}>Reset your password</Link></p>}<button className="button button-primary auth-submit" type="submit" disabled={busy}>{busy ? "Sending…" : "Send reset instructions"}<span>→</span></button></form><p className="auth-switch"><Link href="/login">← Back to sign in</Link></p></section><footer className="auth-footer">A calmer way to move your career forward.</footer></main>;
}
