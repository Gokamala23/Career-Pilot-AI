export function nearestRankPercentile(values: number[], percentile: number) {
  if (!values.length) return null;
  const sorted = [...values].sort((left, right) => left - right);
  const bounded = Math.min(100, Math.max(0, percentile));
  const index = Math.min(sorted.length - 1, Math.max(0, Math.ceil((bounded / 100) * sorted.length) - 1));
  return sorted[index];
}

export function percentage(numerator: number, denominator: number) {
  return denominator > 0 ? Math.round((numerator / denominator) * 100) : 0;
}

const stageOrder = ["CAPTURED", "RESEARCHING", "READY_TO_APPLY", "APPLIED", "INTERVIEWING", "OFFER", "ACCEPTED"];
type Application = { id: string; stage: string; createdAt: Date; lastStageAt: Date; decisions: Array<{ fromStage: string; toStage: string; createdAt: Date }> };

export function calculateStageDurations(applications: Application[], now = new Date()) {
  const buckets = new Map<string, number[]>();
  const add = (stage: string, durationMs: number) => {
    const days = durationMs / 86_400_000;
    if (days <= 0 || days >= 365) return;
    const bucket = buckets.get(stage) ?? [];
    bucket.push(days); buckets.set(stage, bucket);
  };
  for (const application of applications) {
    const decisions = [...application.decisions].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
    let previousAt = application.createdAt;
    for (const decision of decisions) {
      add(decision.fromStage, decision.createdAt.getTime() - previousAt.getTime());
      previousAt = decision.createdAt;
    }
    const currentSince = application.lastStageAt.getTime() > previousAt.getTime() ? application.lastStageAt : new Date(previousAt);
    add(application.stage, now.getTime() - currentSince.getTime());
  }
  return [...buckets.entries()].map(([stage, days]) => ({ stage: stage.replace(/_/g, " "), avgDays: Math.round(days.reduce((sum, day) => sum + day, 0) / days.length * 10) / 10, count: days.length }));
}

export function calculateVelocity(applications: Application[], rangeDays: number, now = new Date()) {
  const monthCount = rangeDays <= 30 ? 1 : rangeDays <= 90 ? 3 : rangeDays <= 180 ? 6 : 12;
  const firstMonth = new Date(now.getFullYear(), now.getMonth() - monthCount + 1, 1);
  const buckets = Array.from({ length: monthCount }, (_, index) => {
    const date = new Date(firstMonth.getFullYear(), firstMonth.getMonth() + index, 1);
    return { month: date.toLocaleDateString("en-US", { month: "short", ...(monthCount > 6 ? { year: "2-digit" } : {}) }), capturedIds: new Set<string>(), advancedIds: new Set<string>() };
  });
  const indexFor = (date: Date) => (date.getFullYear() - firstMonth.getFullYear()) * 12 + date.getMonth() - firstMonth.getMonth();
  for (const application of applications) {
    const capturedIndex = indexFor(application.createdAt);
    if (capturedIndex >= 0 && capturedIndex < buckets.length) buckets[capturedIndex].capturedIds.add(application.id);
    for (const decision of application.decisions) {
      const eventIndex = indexFor(decision.createdAt);
      const advanced = stageOrder.indexOf(decision.toStage) > stageOrder.indexOf(decision.fromStage);
      if (advanced && eventIndex >= 0 && eventIndex < buckets.length) buckets[eventIndex].advancedIds.add(application.id);
    }
  }
  return buckets.map(({ month, capturedIds, advancedIds }) => ({ month, captured: capturedIds.size, advanced: advancedIds.size }));
}
