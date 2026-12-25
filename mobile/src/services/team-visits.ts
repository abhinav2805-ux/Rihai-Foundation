import { apiRequest } from "@/services/api";
import type { NearestSathi, TeamVisitDetail, TeamVisitRow, TeamVisitView } from "@/types/team-visit";

const path = (id: string) => `/admin/visits/${encodeURIComponent(id)}`;

export function listTeamVisits(view: TeamVisitView, page: number, limit: number) {
  return apiRequest<TeamVisitRow[]>(`/admin/visits?view=${view}&page=${page}&limit=${limit}`);
}

export function getTeamVisit(id: string) {
  return apiRequest<TeamVisitDetail>(path(id));
}

export function listNearestSathis(id: string) {
  return apiRequest<NearestSathi[]>(`${path(id)}/sathis`);
}

export function confirmTeamVisit(id: string, accountId: string) {
  return apiRequest<TeamVisitDetail>(`${path(id)}/confirm`, { method: "POST", body: { accountId } });
}

export function changeTeamVisit(id: string, change: "hold" | "resume" | "cancel" | "help-handled", reason?: string) {
  return apiRequest<TeamVisitDetail>(`${path(id)}/${change}`, { method: "POST", body: reason ? { reason } : undefined });
}
