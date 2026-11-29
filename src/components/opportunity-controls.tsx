"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function SavedToggle({ workspaceId, opportunityId, initialSaved }: { workspaceId: string; opportunityId: string; initialSaved: boolean }) {
  const [saved, setSaved] = useState(initialSaved);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function toggle() {
    setBusy(true); setError("");
    try {
      const response = await fetch(`/api/workspaces/${workspaceId}/opportunities/${opportunityId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ isSaved: !saved }) });
      if (!response.ok) { setError("Couldn’t update saved status."); return; }
      setSaved(!saved);
    } catch { setError("Couldn’t update saved status."); }
    finally { setBusy(false); }
  }
  return <span className="saved-control"><button type="button" className={`saved-toggle${saved ? " is-saved" : ""}`} aria-pressed={saved} aria-label={saved ? "Remove from saved roles" : "Save this role"} disabled={busy} onClick={toggle}>{saved ? "★ Saved" : "☆ Save"}</button>{error && <small role="alert">{error}</small>}</span>;
}

export function FitScoreButton({ workspaceId, opportunityId, currentScore }: { workspaceId: string; opportunityId: string; currentScore: number | null }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ score: number; summary: string; source: string } | null>(null);
  async function score() {
    setBusy(true); setError("");
    try {
      const response = await fetch(`/api/workspaces/${workspaceId}/opportunities/${opportunityId}/score-fit`, { method: "POST" });
      const data = await response.json();
      if (!response.ok) { setError(data.error || "Fit scoring is unavailable."); return; }
      setResult({ score: data.fit.score, summary: data.fit.summary, source: data.source }); router.refresh();
    } catch { setError("Fit scoring is unavailable. Please try again."); }
    finally { setBusy(false); }
  }
  return <div className="fit-score-control"><button type="button" className="small-link" disabled={busy} onClick={score}>{busy ? "Scoring…" : currentScore === null ? "Score fit" : `Score fit · ${currentScore}%`}</button>{result && <p role="status"><b>{result.score}% fit</b> · {result.summary}{result.source === "deterministic" ? " (skill overlap estimate)" : ""}</p>}{error && <small role="alert">{error}</small>}</div>;
}

export function ExtractJobButton({ workspaceId, opportunityId }: { workspaceId: string; opportunityId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  async function extract() {
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch(`/api/workspaces/${workspaceId}/opportunities/${opportunityId}/extract`, { method: "POST" });
      const data = await response.json();
      if (!response.ok) { setError(data.error || "Extraction is unavailable."); return; }
      setMessage("Job details updated."); router.refresh();
    } catch { setError("Extraction is unavailable. Please try again."); }
    finally { setBusy(false); }
  }
  return <div className="fit-score-control"><button type="button" className="small-link" disabled={busy} onClick={extract}>{busy ? "Extracting…" : "Extract job details"}</button>{message && <small role="status">{message}</small>}{error && <small role="alert">{error}</small>}</div>;
}
