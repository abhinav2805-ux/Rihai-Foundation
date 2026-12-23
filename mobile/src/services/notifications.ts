import { apiRequest } from "@/services/api";
import { PREVIEW_MODE } from "@/services/config";
import type { AppNotification } from "@/types";

export async function listNotifications(): Promise<AppNotification[]> {
  if (PREVIEW_MODE) return [];
  return apiRequest<AppNotification[]>("/notifications");
}

export async function markAllNotificationsRead(): Promise<void> {
  if (PREVIEW_MODE) return;
  await apiRequest("/notifications/read-all", { method: "POST" });
}
