import { apiRequest } from "@/services/api";
import type { AppNotification } from "@/types";

export async function listNotifications(): Promise<AppNotification[]> {
  return apiRequest<AppNotification[]>("/notifications");
}

export async function markNotificationRead(id: string): Promise<void> {
  await apiRequest(`/notifications/${encodeURIComponent(id)}/read`, { method: "POST" });
}

export async function markAllNotificationsRead(): Promise<void> {
  await apiRequest("/notifications/read-all", { method: "POST" });
}
