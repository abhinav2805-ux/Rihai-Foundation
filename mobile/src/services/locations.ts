import { apiRequest } from "@/services/api";

export async function listDistricts(state: string): Promise<string[]> {
  return apiRequest<string[]>(`/locations/districts?state=${encodeURIComponent(state)}`);
}

export async function listPoliceStations(state: string, district: string): Promise<string[]> {
  return apiRequest<string[]>(
    `/locations/police-stations?state=${encodeURIComponent(state)}&district=${encodeURIComponent(district)}`
  );
}
