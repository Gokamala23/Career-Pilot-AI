export const applicationStages = ["CAPTURED", "RESEARCHING", "READY_TO_APPLY", "APPLIED", "INTERVIEWING", "OFFER", "ACCEPTED", "REJECTED", "WITHDRAWN", "ARCHIVED"] as const;
export type PipelineStage = (typeof applicationStages)[number];

export const stageLabels: Record<PipelineStage, string> = {
  CAPTURED: "Captured", RESEARCHING: "Researching", READY_TO_APPLY: "Ready to apply", APPLIED: "Applied", INTERVIEWING: "Interviewing", OFFER: "Offer", ACCEPTED: "Accepted", REJECTED: "Rejected", WITHDRAWN: "Withdrawn", ARCHIVED: "Archived",
};

export const stageTransitions: Record<PipelineStage, PipelineStage[]> = {
  CAPTURED: ["RESEARCHING", "READY_TO_APPLY", "ARCHIVED"],
  RESEARCHING: ["CAPTURED", "READY_TO_APPLY", "ARCHIVED"],
  READY_TO_APPLY: ["RESEARCHING", "APPLIED", "ARCHIVED"],
  APPLIED: ["READY_TO_APPLY", "INTERVIEWING", "OFFER", "REJECTED", "WITHDRAWN", "ARCHIVED"],
  INTERVIEWING: ["APPLIED", "OFFER", "REJECTED", "WITHDRAWN", "ARCHIVED"],
  OFFER: ["INTERVIEWING", "ACCEPTED", "REJECTED", "WITHDRAWN", "ARCHIVED"],
  ACCEPTED: ["ARCHIVED"],
  REJECTED: ["ARCHIVED"],
  WITHDRAWN: ["ARCHIVED"],
  ARCHIVED: ["RESEARCHING"],
};

export function canTransitionStage(from: PipelineStage | string, to: PipelineStage | string) {
  return from === to || (from in stageTransitions && stageTransitions[from as PipelineStage].includes(to as PipelineStage));
}
