"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

export function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [complete, setComplete] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError("");
    if (password !== confirmPassword) { setError("Those passwords don’t match."); return; }
    setBusy(true);
    try {
      const response = await fetch("/api/reset-password", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token, password }) });
      const payload = await response.json();
      if (!response.ok) { setError(payload.error ?? "This reset link is invalid or expired."); return; }
      setComplete(true);
      setTimeout(() => router.replace("/login"), 1600);
    } catch { setError("We couldn’t reset your password. Please try again."); }
    finally { setBusy(false); }
  }

  return <main className="auth-page"><Link className="brand" href="/">Career<span>Pilot</span><i>AI</i></Link><section className="auth-card"><div className="eyebrow"><span className="status-dot" /> ACCOUNT RECOVERY</div><h1>Choose a new password.</h1><p>Use at least 8 characters. Your reset link can only be used once.</p>{complete ? <p className="form-message" role="status">Your password has been reset. Taking you to sign in…</p> : <form className="auth-form" onSubmit={submit}><label htmlFor="new-password">New password</label><input id="new-password" autoComplete="new-password" type="password" required minLength={8} maxLength={128} value={password} onChange={(event)=>setPassword(event.target.value)} /><label htmlFor="confirm-password">Confirm password</label><input id="confirm-password" autoComplete="new-password" type="password" required minLength={8} maxLength={128} value={confirmPassword} onChange={(event)=>setConfirmPassword(event.target.value)} />{error && <p className="form-error" role="alert">{error}</p>}<button className="button button-primary auth-submit" type="submit" disabled={busy || !token}>{busy ? "Resetting…" : "Reset password"}<span>→</span></button></form>}<p className="auth-switch"><Link href="/login">← Back to sign in</Link></p></section><footer className="auth-footer">A calmer way to move your career forward.</footer></main>;
}
