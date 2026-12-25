import { apiRequest } from "@/services/api";
import { appendFiles } from "@/services/files";
import type { Attachment } from "@/types";
import type { TeamCaseRow, TeamLeadRow, TeamMemberDetail, TeamMemberRow, TeamStats } from "@/types/team";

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

export function getTeamMember(id: string) {
  return apiRequest<TeamMemberDetail>(`/admin/members/${id}`);
}

export function reviewTeamDocument(id: string, status: "accepted" | "rejected") {
  return apiRequest(`/admin/id-documents/${id}/review`, { method: "POST", body: { status } });
}

export function setTeamApproval(id: string, approval: string, note?: string) {
  return apiRequest(`/admin/members/${id}/approval`, { method: "POST", body: { approval, note } });
}

export async function addTeamMemberDocument(id: string, kind: string, file: Attachment) {
  const form = new FormData();
  form.append("kind", kind);
  await appendFiles(form, "idCard", [file]);
  return apiRequest<TeamMemberDetail>(`/admin/members/${id}/documents`, { method: "POST", body: form });
}
