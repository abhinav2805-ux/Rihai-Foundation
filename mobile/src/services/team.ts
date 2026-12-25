import { apiRequest } from "@/services/api";
import type { TeamCaseRow, TeamLeadRow, TeamMemberRow, TeamStats } from "@/types/team";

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
