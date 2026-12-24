import { apiRequest } from "@/services/api";

export type SupportContacts = {
  phone: string | null;
  whatsapp: string | null;
};

export async function getSupportContacts(): Promise<SupportContacts> {
  return apiRequest<SupportContacts>("/public/support");
}
