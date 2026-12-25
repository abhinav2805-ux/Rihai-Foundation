import type { Messages } from "@/i18n";

export function roleLabel(t: Messages, role: string) {
  if (role === "advocate") return t.team.roleAdvocate;
  if (role === "volunteer") return t.team.roleVolunteer;
  if (role === "trainee") return t.team.roleTrainee;
  if (role === "client") return t.team.roleClient;
  return role;
}

export function approvalLabel(t: Messages, approval: string) {
  if (approval === "pending") return t.team.approvalPending;
  if (approval === "approved") return t.team.approvalApproved;
  if (approval === "rejected") return t.team.approvalRejected;
  if (approval === "suspended") return t.team.approvalSuspended;
  if (approval === "not_needed") return t.team.approvalNotNeeded;
  return approval;
}

export function idStatusLabel(t: Messages, status: string) {
  if (status === "missing") return t.team.idMissing;
  if (status === "waiting") return t.team.idWaiting;
  if (status === "accepted") return t.team.idAccepted;
  if (status === "rejected") return t.team.idRejected;
  return status;
}

export function kindsForRole(role: string) {
  if (role === "advocate") return ["bar_council_id"] as const;
  if (role === "volunteer") return ["aadhaar", "driving_licence", "photo_id"] as const;
  if (role === "trainee") return ["college_id"] as const;
  return [] as const;
}

export function statusLabel(t: Messages, status: string) {
  const labels = t.family.caseStatus as Record<string, string>;
  return labels[status] ?? status;
}

export function leadStatusLabel(t: Messages, status: string) {
  const labels = t.team.leadStatus as Record<string, string>;
  return labels[status] ?? status;
}

export function leadWantsLabel(t: Messages, wants: string) {
  const labels = t.team.leadWants as Record<string, string>;
  return labels[wants] ?? wants;
}

export function paymentStatusLabel(t: Messages, status: string) {
  const labels = t.team.paymentStatus as Record<string, string>;
  return labels[status] ?? status;
}

export function leadChannelLabel(t: Messages, channel: string) {
  const labels = t.team.leadChannel as Record<string, string>;
  return labels[channel] ?? channel;
}

export function kindLabel(t: Messages, kind: string) {
  if (kind === "bar_council_id") return t.team.kindBar;
  if (kind === "aadhaar") return t.team.kindAadhaar;
  if (kind === "driving_licence") return t.team.kindLicence;
  if (kind === "photo_id") return t.team.kindPhoto;
  if (kind === "college_id") return t.team.kindCollege;
  return kind;
}
