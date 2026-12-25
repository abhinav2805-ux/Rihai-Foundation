import { apiRequest } from "@/services/api";

export type Point = { lat: number; lng: number };

export type NearbyVisit = {
  id: string;
  /** Null when the family has not registered a matter yet. */
  caseId: string | null;
  km: number;
  slotStart: string;
  slotEnd: string;
  offered: boolean;
};

export type NearbyResult = {
  visits: NearbyVisit[];
  rules: { minKm: number; maxKm: number; defaultKm: number };
};

/** Without `km` the server uses its own starting distance. */
export function listNearbyVisits(from: Point, km?: number) {
  return apiRequest<NearbyResult>("/member/visits/nearby", { method: "POST", body: { ...from, km } });
}

export function offerVisit(id: string, from: Point) {
  return apiRequest<{ offered: boolean }>(`/member/visits/${encodeURIComponent(id)}/offer`, { method: "POST", body: from });
}

export function withdrawVisit(id: string) {
  return apiRequest<{ offered: boolean }>(`/member/visits/${encodeURIComponent(id)}/withdraw`, { method: "POST" });
}
