"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { applicationStages, canTransitionStage, stageLabels, stageTransitions, type PipelineStage } from "@/lib/application-stages";
import { ExtractJobButton, FitScoreButton, SavedToggle } from "@/components/opportunity-controls";

type Decision = { id: string; fromStage: PipelineStage; toStage: PipelineStage; note: string | null; createdAt: string };
export type PipelineOpportunity = { id: string; title: string | null; location: string | null; sourceUrl: string | null; rawInput: string | null; company: { name: string } | null; application: { id: string; stage: PipelineStage; isSaved: boolean; fitScore: number | null; outcomeNotes: string | null; appliedAt: string | null; decisions: Decision[] } | null };

export function KanbanBoard({ workspaceId, opportunities }: { workspaceId: string; opportunities: PipelineOpportunity[] }) {
  const router = useRouter();
  const [draggedId, setDraggedId] = useState("");
  const [selected, setSelected] = useState<PipelineOpportunity | null>(null);
  const [busyId, setBusyId] = useState("");
  const [message, setMessage] = useState("");
  const columns = useMemo(() => Object.fromEntries(applicationStages.map((stage) => [stage, opportunities.filter((item) => item.application?.stage === stage)])) as Record<PipelineStage, PipelineOpportunity[]>, [opportunities]);

  async function move(opportunity: PipelineOpportunity, stage: PipelineStage, note = "Stage corrected in the pipeline.", outcomeNotes?: string) {
    const current = opportunity.application?.stage;
    if (!current || (current === stage && outcomeNotes === undefined)) return;
    if (!canTransitionStage(current, stage)) { setMessage(`Moving from ${stageLabels[current]} to ${stageLabels[stage]} isn’t allowed. Reopen or correct the stage first.`); return; }
    setBusyId(opportunity.id); setMessage("");
    try {
      const response = await fetch(`/api/workspaces/${workspaceId}/opportunities/${opportunity.id}/stage`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ stage, note, ...(outcomeNotes !== undefined ? { outcomeNotes } : {}) }) });
      const data = await response.json();
      if (!response.ok) { setMessage(data.error || "The stage could not be changed."); return; }
      setSelected(null); router.refresh();
    } catch { setMessage("The stage could not be changed. Please try again."); }
    finally { setBusyId(""); }
  }

  return <><div className="kanban-board" aria-label="Application pipeline board">{applicationStages.map((stage) => <section className="kanban-column" key={stage} aria-label={`${stageLabels[stage]} applications`} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); const id = event.dataTransfer.getData("text/plain") || draggedId; const opportunity = opportunities.find((item) => item.id === id); if (opportunity) void move(opportunity, stage, `Moved from ${stageLabels[opportunity.application!.stage]} to ${stageLabels[stage]} using the pipeline board.`); setDraggedId(""); }}><header><h2>{stageLabels[stage]}</h2><span>{columns[stage].length}</span></header>{columns[stage].map((opportunity) => <article className={`kanban-card${busyId === opportunity.id ? " is-busy" : ""}`} key={opportunity.id} draggable onDragStart={(event) => { setDraggedId(opportunity.id); event.dataTransfer.setData("text/plain", opportunity.id); event.dataTransfer.effectAllowed = "move"; }} onDragEnd={() => setDraggedId("")}><button className="kanban-card-title" type="button" onClick={() => setSelected(opportunity)}>{opportunity.title || "Untitled role"}</button><p>{opportunity.company?.name || "Company not added"}</p>{opportunity.location && <small>{opportunity.location}</small>}{opportunity.application?.fitScore !== null && opportunity.application?.fitScore !== undefined && <span className="fit-pill">{opportunity.application.fitScore}% fit</span>}<label className="stage-correction-label" htmlFor={`stage-${opportunity.id}`}>Move to</label><select id={`stage-${opportunity.id}`} aria-label={`Move ${opportunity.title || "opportunity"} to a stage`} value={opportunity.application?.stage} disabled={busyId === opportunity.id} onChange={(event) => void move(opportunity, event.target.value as PipelineStage)}><option value={opportunity.application!.stage}>{stageLabels[opportunity.application!.stage]}</option>{stageTransitions[opportunity.application!.stage].map((next) => <option value={next} key={next}>{stageLabels[next]}</option>)}</select><div className="kanban-card-actions"><SavedToggle workspaceId={workspaceId} opportunityId={opportunity.id} initialSaved={opportunity.application?.isSaved ?? false} /><button type="button" className="small-link" onClick={() => setSelected(opportunity)}>Details</button></div><div className="kanban-ai-actions"><FitScoreButton workspaceId={workspaceId} opportunityId={opportunity.id} currentScore={opportunity.application?.fitScore ?? null} />{opportunity.rawInput && !/^https?:\/\//i.test(opportunity.rawInput) && <ExtractJobButton workspaceId={workspaceId} opportunityId={opportunity.id} />}</div></article>)}</section>)}</div>{message && <p className="form-error pipeline-feedback" role="alert">{message}</p>}{selected && <ApplicationDetail opportunity={selected} onClose={() => setSelected(null)} onSave={move} busy={busyId === selected.id} />}</>;
}

function ApplicationDetail({ opportunity, onClose, onSave, busy }: { opportunity: PipelineOpportunity; onClose: () => void; onSave: (opportunity: PipelineOpportunity, stage: PipelineStage, note?: string, outcomeNotes?: string) => Promise<void>; busy: boolean }) {
  const application = opportunity.application!;
  const [stage, setStage] = useState<PipelineStage>(application.stage);
  const [note, setNote] = useState("");
  const [outcomeNotes, setOutcomeNotes] = useState(application.outcomeNotes || "");
  return <div className="drawer-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><aside className="application-drawer" role="dialog" aria-modal="true" aria-labelledby="application-drawer-title"><button className="capture-close" type="button" aria-label="Close application details" onClick={onClose}>×</button><div className="eyebrow"><span className="status-dot" /> APPLICATION DETAILS</div><h2 id="application-drawer-title">{opportunity.title || "Untitled role"}</h2><p>{opportunity.company?.name || "Company not added"}{opportunity.location ? ` · ${opportunity.location}` : ""}</p>{opportunity.sourceUrl && <a className="source-link" href={opportunity.sourceUrl} target="_blank" rel="noreferrer">Open saved job link ↗</a>}<form className="auth-form drawer-form" onSubmit={(event) => { event.preventDefault(); void onSave(opportunity, stage, note, outcomeNotes); }}><label htmlFor="application-stage">Pipeline stage</label><select id="application-stage" value={stage} onChange={(event) => setStage(event.target.value as PipelineStage)}>{stage === application.stage && <option value={stage}>{stageLabels[stage]}</option>}{stageTransitions[application.stage].map((next) => <option key={next} value={next}>{stageLabels[next]}</option>)}</select><label htmlFor="decision-note">Decision note <span className="field-hint">(saved to history when the stage changes)</span></label><textarea id="decision-note" rows={3} maxLength={1000} value={note} onChange={(event) => setNote(event.target.value)} placeholder="What changed or what did you decide?" /><label htmlFor="outcome-notes">Outcome notes</label><textarea id="outcome-notes" rows={4} maxLength={2000} value={outcomeNotes} onChange={(event) => setOutcomeNotes(event.target.value)} placeholder="Capture context about the role or outcome." /><button className="button button-primary auth-submit" type="submit" disabled={busy}>{busy ? "Saving…" : "Save changes"}<span>→</span></button></form><section className="decision-history"><h3>Decision history</h3>{application.decisions.length ? <ol>{application.decisions.map((decision) => <li key={decision.id}><b>{stageLabels[decision.fromStage]} → {stageLabels[decision.toStage]}</b><time>{new Date(decision.createdAt).toLocaleDateString()}</time>{decision.note && <p>{decision.note}</p>}</li>)}</ol> : <p>No stage changes recorded yet.</p>}</section></aside></div>;
}
