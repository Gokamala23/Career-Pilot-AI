"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

type CandidateProfileValues = { headline?: string | null; summary?: string | null; yearsExperience?: number | null; skills?: string[]; desiredRoles?: string[]; locations?: string[]; minSalary?: number | null };

export function CandidateProfileForm({ initialProfile, mode, defaultWorkspaceName = "" }: { initialProfile: CandidateProfileValues | null; mode: "onboarding" | "profile"; defaultWorkspaceName?: string }) {
  const router = useRouter();
  const [headline, setHeadline] = useState(initialProfile?.headline || "");
  const [summary, setSummary] = useState(initialProfile?.summary || "");
  const [yearsExperience, setYearsExperience] = useState(String(initialProfile?.yearsExperience ?? ""));
  const [skills, setSkills] = useState((initialProfile?.skills || []).join(", "));
  const [desiredRoles, setDesiredRoles] = useState((initialProfile?.desiredRoles || []).join(", "));
  const [locations, setLocations] = useState((initialProfile?.locations || []).join(", "));
  const [workspaceName, setWorkspaceName] = useState(defaultWorkspaceName);
  const [invitationToken, setInvitationToken] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setSaved(false);
    const list = (value: string) => value.split(",").map((part) => part.trim()).filter(Boolean);
    const payload = { headline, summary, yearsExperience: Number(yearsExperience), skills: list(skills), desiredRoles: list(desiredRoles), locations: list(locations), ...(mode === "onboarding" ? { workspaceName, ...(invitationToken.trim() ? { invitationToken: invitationToken.trim() } : {}) } : {}) };
    try {
      const response = await fetch(mode === "onboarding" ? "/api/onboarding" : "/api/profile", { method: mode === "onboarding" ? "POST" : "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await response.json();
      if (!response.ok) { setError(data.error || "Please review the details and try again."); return; }
      setSaved(true);
      if (mode === "onboarding") { router.replace("/dashboard"); router.refresh(); }
    } catch { setError("We couldn’t save your details. Please try again."); }
    finally { setBusy(false); }
  }

  return <form className="auth-form profile-form" onSubmit={submit}>
    {mode === "onboarding" && <><label htmlFor="profile-workspace">Workspace name</label><input id="profile-workspace" required={!invitationToken} minLength={2} maxLength={80} value={workspaceName} onChange={(event) => setWorkspaceName(event.target.value)} /><span className="field-hint">Start a new workspace, or paste an invitation token below to join one.</span><label htmlFor="profile-invitation">Invitation token <span className="field-hint">(optional)</span></label><input id="profile-invitation" maxLength={128} value={invitationToken} onChange={(event) => setInvitationToken(event.target.value)} /></>}
    <label htmlFor="profile-headline">Professional headline</label><input id="profile-headline" required minLength={2} maxLength={120} placeholder="Product analyst with a customer-first mindset" value={headline} onChange={(event) => setHeadline(event.target.value)} />
    <label htmlFor="profile-summary">About you <span className="field-hint">(optional)</span></label><textarea id="profile-summary" maxLength={1200} rows={4} value={summary} onChange={(event) => setSummary(event.target.value)} />
    <label htmlFor="profile-experience">Years of experience</label><input id="profile-experience" required type="number" min="0" max="60" step="0.1" value={yearsExperience} onChange={(event) => setYearsExperience(event.target.value)} />
    <label htmlFor="profile-skills">Skills</label><input id="profile-skills" required placeholder="SQL, Python, Product analytics" value={skills} onChange={(event) => setSkills(event.target.value)} /><span className="field-hint">Separate skills with commas, up to 40 skills.</span>
    <label htmlFor="profile-roles">Roles you’re interested in <span className="field-hint">(optional)</span></label><input id="profile-roles" placeholder="Product analyst, Data analyst" value={desiredRoles} onChange={(event) => setDesiredRoles(event.target.value)} />
    <label htmlFor="profile-locations">Preferred locations <span className="field-hint">(optional)</span></label><input id="profile-locations" placeholder="Bengaluru, Remote" value={locations} onChange={(event) => setLocations(event.target.value)} />
    {error && <p className="form-error" role="alert">{error}</p>}{saved && mode === "profile" && <p className="form-message" role="status">Your profile is saved.</p>}
    <button className="button button-primary auth-submit" type="submit" disabled={busy}>{busy ? "Saving…" : mode === "onboarding" ? "Finish setup" : "Save profile"}<span>→</span></button>
  </form>;
}
