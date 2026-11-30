"use client";

import { signIn } from "next-auth/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

export function LoginForm({ callbackUrl, googleEnabled }: { callbackUrl: string; googleEnabled: boolean }) {
  const router = useRouter();
  const returnTo = callbackUrl.startsWith("/") && !callbackUrl.startsWith("//") && !callbackUrl.includes("\\") ? callbackUrl : "/dashboard";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const result = await signIn("credentials", { email, password, redirect: false });
      if (result?.error) {
        setError("We couldn’t sign you in with those details. Check your email and password and try again.");
        return;
      }
      router.replace(returnTo);
      router.refresh();
    } catch {
      setError("Sign-in is temporarily unavailable. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return <main className="auth-page"><Link className="brand" href="/">Career<span>Pilot</span><i>AI</i></Link><section className="auth-card"><div className="eyebrow"><span className="status-dot" /> YOUR NEXT CHAPTER</div><h1>Welcome back.</h1><p>Sign in to return to your career workspace.</p>{googleEnabled && <button className="oauth-button" type="button" disabled={busy} onClick={() => signIn("google", { redirectTo: returnTo })}><span className="google-g">G</span> Continue with Google</button>}{googleEnabled && <div className="auth-divider"><span>or use email</span></div>}<form className="auth-form" onSubmit={submit}><label htmlFor="login-email">Email address</label><input id="login-email" autoComplete="email" type="email" required maxLength={254} value={email} onChange={(event)=>setEmail(event.target.value)} /><label htmlFor="login-password">Password</label><input id="login-password" autoComplete="current-password" type="password" required maxLength={128} value={password} onChange={(event)=>setPassword(event.target.value)} /><div className="form-meta"><span>Use the credentials for your account.</span><Link href="/forgot-password">Forgot password?</Link></div>{error && <p className="form-error" role="alert">{error}</p>}<button className="button button-primary auth-submit" type="submit" disabled={busy}>{busy ? "Signing in…" : "Sign in"}<span>→</span></button></form><p className="auth-switch">New to CareerPilot? <Link href="/register">Create an account</Link></p></section><footer className="auth-footer">A calmer way to move your career forward.</footer></main>;
}
