import type { Messages } from "@/i18n";
import type { CaseVisit } from "@/services/visits";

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
export function visitNow(t: Messages, visit: CaseVisit) {
  if (visit.status === "Cancelled") return t.family.visitCancelled;
  if (visit.status === "On hold") return t.family.visitOnHold;
  if (visit.askAgain) return t.family.visitNobody;
  const searching = visit.steps.find((step) => step.key === "searching");
  const step = searching ?? visit.steps.filter((item) => item.done).at(-1);
  return step ? visitStepLabel(t, step.key) : t.family.visitCard;
}
