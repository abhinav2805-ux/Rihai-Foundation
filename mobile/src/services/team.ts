import { apiRequest } from "@/services/api";
import { appendFiles } from "@/services/files";
import type { Attachment } from "@/types";
import type {
  TeamCaseDetail,
  TeamCaseRow,
  TeamLeadDetail,
  TeamLeadRow,
  TeamMemberDetail,
  TeamMemberRow,
  TeamOutboxRow,
  TeamPaymentRow,
  TeamStats,
} from "@/types/team";

function query(params: Record<string, string | number | boolean | undefined>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === "") continue;
    search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
}

export function getTeamStats() {
  return apiRequest<TeamStats>("/admin/stats");
}

export function listTeamCases(params: Record<string, string | number | boolean | undefined>) {
  return apiRequest<TeamCaseRow[]>(`/admin/cases${query(params)}`);
}

export function listTeamMembers(params: Record<string, string | number | boolean | undefined>) {
  return apiRequest<TeamMemberRow[]>(`/admin/members${query(params)}`);
}

export function listTeamLeads(params: Record<string, string | number | boolean | undefined>) {
  return apiRequest<TeamLeadRow[]>(`/admin/leads${query(params)}`);
}

export function getTeamLead(id: string) {
  return apiRequest<TeamLeadDetail>(`/admin/leads/${id}`);
}

export function createTeamLead(body: Record<string, unknown>) {
  return apiRequest<TeamLeadDetail>("/admin/leads", { method: "POST", body });
}

export function patchTeamLead(id: string, body: Record<string, unknown>) {
  return apiRequest(`/admin/leads/${id}`, { method: "PATCH", body });
}

export async function createTeamCase(fields: Record<string, string | undefined>, files: Attachment[] = []) {
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    if (value?.trim()) form.append(key, value.trim());
  }
  await appendFiles(form, "documents", files);
  return apiRequest<{ id: string; caseId: string }>("/admin/cases", { method: "POST", body: form });
}

export function getTeamMember(id: string) {
  return apiRequest<TeamMemberDetail>(`/admin/members/${id}`);
}

export function reviewTeamDocument(id: string, status: "accepted" | "rejected") {
  return apiRequest(`/admin/id-documents/${id}/review`, { method: "POST", body: { status } });
}

export function setTeamApproval(id: string, approval: string, note?: string) {
  return apiRequest(`/admin/members/${id}/approval`, { method: "POST", body: { approval, note } });
}

export function getTeamCase(ref: string) {
  return apiRequest<TeamCaseDetail>(`/admin/cases/${encodeURIComponent(ref)}`);
}

export function patchTeamCase(ref: string, body: Record<string, unknown>) {
  return apiRequest(`/admin/cases/${encodeURIComponent(ref)}`, { method: "PATCH", body });
}

export function assignTeamCase(ref: string, body: Record<string, unknown>) {
  return apiRequest(`/admin/cases/${encodeURIComponent(ref)}/assignment`, { method: "PUT", body });
}

export function checkTeamReview(id: string, status: "checked" | "returned", note?: string) {
  return apiRequest(`/admin/case-reviews/${id}`, { method: "POST", body: { status, note } });
}

export async function sendTeamUpdate(
  ref: string,
  input: { type: string; hearingDate?: string; note?: string; visibleToFamily: boolean },
  files: Attachment[] = []
) {
  const form = new FormData();
  form.append("type", input.type);
  form.append("visibleToFamily", input.visibleToFamily ? "true" : "false");
  if (input.hearingDate?.trim()) form.append("hearingDate", input.hearingDate.trim());
  if (input.note?.trim()) form.append("note", input.note.trim());
  await appendFiles(form, "files", files);
  return apiRequest(`/cases/${encodeURIComponent(ref)}/updates`, { method: "POST", body: form });
}

export function listTeamPayments(params: Record<string, string | number | boolean | undefined>) {
  return apiRequest<TeamPaymentRow[]>(`/admin/payments${query(params)}`);
}

export function verifyTeamPayment(id: string, status: "verified" | "failed" | "refunded", note?: string) {
  return apiRequest(`/admin/payments/${id}/verify`, { method: "POST", body: { status, note } });
}

export function listTeamOutbox(params: Record<string, string | number | boolean | undefined>) {
  return apiRequest<TeamOutboxRow[]>(`/admin/outbox${query(params)}`);
}

export function markTeamMessageSent(id: string) {
  return apiRequest(`/admin/outbox/${id}/sent`, { method: "POST" });
}

export function markTeamMessageFailed(id: string) {
  return apiRequest(`/admin/outbox/${id}/failed`, { method: "POST" });
}

export async function addTeamMemberDocument(id: string, kind: string, file: Attachment) {
  const form = new FormData();
  form.append("kind", kind);
  await appendFiles(form, "idCard", [file]);
  return apiRequest<TeamMemberDetail>(`/admin/members/${id}/documents`, { method: "POST", body: form });
}
