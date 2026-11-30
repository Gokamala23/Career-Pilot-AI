"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

export function QuickCapture({ workspaceId }: { workspaceId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const payload = Object.fromEntries(form.entries());
    try {
      const response = await fetch(`/api/workspaces/${workspaceId}/opportunities`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await response.json();
      if (!response.ok) { setError(data.error || "We couldn’t save this opportunity."); return; }
      setNotice("Opportunity added to your pipeline."); setOpen(false); formElement.reset(); router.refresh();
    } catch { setError("We couldn’t save this opportunity. Please try again."); }
    finally { setBusy(false); }
  }

  return <><button className="button button-primary" type="button" onClick={() => { setError(""); setOpen(true); }}>＋ Capture an opportunity</button>{notice && <span className="capture-notice" role="status">{notice}</span>}{open && <div className="capture-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }}><section className="capture-dialog" role="dialog" aria-modal="true" aria-labelledby="capture-title"><button className="capture-close" type="button" aria-label="Close capture form" onClick={() => setOpen(false)}>×</button><div className="eyebrow"><span className="status-dot" /> QUICK CAPTURE</div><h2 id="capture-title">Save a role for later.</h2><p>Add a job URL or paste the description. CareerPilot stores what you provide and never fetches the remote page.</p><form className="auth-form" onSubmit={submit}><label htmlFor="capture-title-input">Job title</label><input id="capture-title-input" name="title" required minLength={2} maxLength={160} placeholder="Product Analyst" /><label htmlFor="capture-company">Company <span className="field-hint">(optional)</span></label><input id="capture-company" name="company" maxLength={120} placeholder="Northstar Labs" /><label htmlFor="capture-location">Location <span className="field-hint">(optional)</span></label><input id="capture-location" name="location" maxLength={160} placeholder="Remote · India" /><label htmlFor="capture-url">Job URL <span className="field-hint">(optional)</span></label><input id="capture-url" name="sourceUrl" type="url" maxLength={2048} placeholder="https://company.example/jobs/123" /><label htmlFor="capture-description">Description <span className="field-hint">(optional)</span></label><textarea id="capture-description" name="description" maxLength={30000} rows={6} placeholder="Paste the role description here." />{error && <p className="form-error" role="alert">{error}</p>}<button className="button button-primary auth-submit" disabled={busy}>{busy ? "Saving…" : "Add to pipeline"}<span>→</span></button></form></section></div>}</>;
}
