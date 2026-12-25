import type { Messages } from "@/i18n";
import type { HomeVisit } from "@/services/visits";

export function visitStepLabel(t: Messages, key: string) {
  const labels: Record<string, string> = {
    registered: t.family.visitStepRegistered,
    searching: t.family.visitStepSearching,
    assigned: t.family.visitStepAssigned,
    on_the_way: t.family.visitStepWay,
    arrived: t.family.visitStepArrived,
    code: t.family.visitStepCode,
    papers: t.family.visitStepPapers,
  };
  return labels[key] ?? key;
}

/** The last thing that happened, in one line. "Looking for a Seva Sathi" counts as happening now. */
export function visitNow(t: Messages, visit: HomeVisit) {
  if (visit.status === "Done") return t.family.visitFinished;
  const stopped =
    visit.status === "Cancelled"
      ? t.family.visitCancelled
      : visit.status === "On hold"
        ? t.family.visitOnHold
        : visit.askAgain
          ? t.family.visitNobody
          : null;
  if (stopped) return visit.caseId ? `${stopped} ${t.family.visitMatterSafe}` : stopped;
  const searching = visit.steps.find((step) => step.key === "searching");
  const step = searching ?? visit.steps.filter((item) => item.done).at(-1);
  return step ? visitStepLabel(t, step.key) : t.family.visitCard;
}
