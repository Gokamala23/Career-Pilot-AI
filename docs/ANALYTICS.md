# Workspace analytics

Analytics are scoped to a workspace membership. SEEKER members see their own applications, AI runs, and RAG sources; OWNER and COACH roles see workspace-level metrics. Application metrics use the selected capture-date window (30, 90, 180, or 365 days).

Response, interview, and offer rates use distinct applications with `appliedAt` set as their denominator. A response is currently represented by an application in Interviewing, Offer, Accepted, or Rejected. Interview rate counts Interviewing, Offer, and Accepted; offer rate counts Offer and Accepted; acceptance rate uses Offer and Accepted as its denominator. Rates round to whole percentages and return zero when their denominator is empty.

Funnel counts use each application's current stage. Stage durations are intervals between persisted `DecisionEvent` records, plus time in the current stage from `lastStageAt`. Velocity counts distinct applications captured by month and distinct applications advanced by month using their persisted decision events. The AI success rate uses completed runs only; p95 latency uses the nearest-rank method over recorded latencies and is `null` when there is no sample. RAG readiness counts the current READY and FAILED knowledge sources.

All charts display explicit empty and loading states. The endpoint bounds AI operational history to the selected date window; this dashboard does not claim RAG retrieval or citation behavior.
