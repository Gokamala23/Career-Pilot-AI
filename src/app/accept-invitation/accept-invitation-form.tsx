"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function AcceptInvitationForm({ token }: { token: string }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function accept() {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/invitations/accept", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }) });
      const data = await response.json();
      if (!response.ok) { setMessage(data.error || "This invitation is invalid or expired."); return; }
      router.replace("/onboarding");
      router.refresh();
    } catch { setMessage("We couldn’t accept this invitation. Please try again."); }
    finally { setBusy(false); }
  }
  return <><div className="auth-placeholder"><span>✳</span><b>Your workspace is ready for you.</b><small>Accept this invitation to join your CareerPilot workspace.</small></div>{message && <p className="form-error" role="alert">{message}</p>}<button className="button button-primary auth-submit" type="button" disabled={busy} onClick={accept}>{busy ? "Accepting…" : "Accept invitation"}<span>→</span></button></>;
}
