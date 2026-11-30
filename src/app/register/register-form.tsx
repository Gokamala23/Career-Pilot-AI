"use client";

import Link from "next/link";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

export function RegisterForm({ callbackUrl = "/onboarding" }: { callbackUrl?: string }) {
  const router = useRouter();
  const returnTo = callbackUrl.startsWith("/") && !callbackUrl.startsWith("//") && !callbackUrl.includes("\\") ? callbackUrl : "/onboarding";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setBusy(true);
    try {
      const response = await fetch("/api/register", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name, email, password }) });
      const payload = await response.json();
      if (!response.ok) { setError(payload.error ?? "We couldn’t create your account. Please try again."); return; }
      const result = await signIn("credentials", { email, password, redirect: false });
      if (result?.error) { router.push("/login"); return; }
      router.replace(returnTo); router.refresh();
    } catch {
      setError("Account creation is temporarily unavailable. Please try again.");
    } finally { setBusy(false); }
  }

  return <main className="auth-page"><Link className="brand" href="/">Career<span>Pilot</span><i>AI</i></Link><section className="auth-card"><div className="eyebrow"><span className="status-dot" /> START WITH A CLEAR PLAN</div><h1>Create your account.</h1><p>Start a workspace for your job search and the people helping you move forward.</p><form className="auth-form" onSubmit={submit}><label htmlFor="register-name">Your name</label><input id="register-name" autoComplete="name" required minLength={2} maxLength={80} value={name} onChange={(event)=>setName(event.target.value)} /><label htmlFor="register-email">Email address</label><input id="register-email" autoComplete="email" type="email" required maxLength={254} value={email} onChange={(event)=>setEmail(event.target.value)} /><label htmlFor="register-password">Password</label><input id="register-password" autoComplete="new-password" type="password" required minLength={8} maxLength={128} value={password} onChange={(event)=>setPassword(event.target.value)} /><small className="field-hint">Use at least 8 characters.</small>{error && <p className="form-error" role="alert">{error}</p>}<button className="button button-primary auth-submit" type="submit" disabled={busy}>{busy ? "Creating account…" : "Create account"}<span>→</span></button></form><p className="auth-switch">Already have an account? <Link href="/login">Sign in</Link></p></section><footer className="auth-footer">Your next step, at your own pace.</footer></main>;
}
