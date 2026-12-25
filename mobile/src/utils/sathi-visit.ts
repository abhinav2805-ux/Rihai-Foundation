import type { Messages } from "@/i18n";
import type { MyVisit } from "@/services/sathi-visits";

export function sathiVisitStatus(t: Messages, visit: MyVisit) {
  if (visit.status === "Accepted") return t.sathiVisit.statusAccepted;
  if (visit.status === "On the way") return t.sathiVisit.statusWay;
  if (visit.status === "Arrived") return t.sathiVisit.statusArrived;
  if (visit.status === "On hold") return t.sathiVisit.statusHold;
  if (visit.status === "Done") return t.sathiVisit.statusDone;
  return t.sathiVisit.gone;
}
