"use client";

import { useState } from "react";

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
