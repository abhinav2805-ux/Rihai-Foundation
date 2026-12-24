import { apiRequest } from "@/services/api";
import { appendFiles } from "@/services/files";
import type { Attachment } from "@/types";

export type MemberCase = {
  id: string;
  caseId: string;
  caseType: string;
  sensitive: boolean;
  district: string;
  state: string;
  status: string;
  description: string | null;
  policeStation: string | null;
  firNumber: string | null;
  sections: string | null;
  clientName: string | null;
  clientPhone: string | null;
  created: string;
  allotment: "offered" | "accepted";
  nextHearing: string | null;
};

export async function listMemberCases(): Promise<MemberCase[]> {
  const result = await apiRequest<{ pending: boolean; cases: MemberCase[] }>("/member/cases");
  return result.cases;
}

export async function respondToMatter(ref: string, status: "accepted" | "declined") {
  return apiRequest<{ status: string }>(`/member/cases/${encodeURIComponent(ref)}/response`, {
    method: "POST",
    body: { status },
  });
}

export async function sendCaseUpdate(
  ref: string,
  input: { type: string; hearingDate?: string; note?: string },
  files: Attachment[] = []
) {
  const form = new FormData();
  form.append("type", input.type);
  if (input.hearingDate?.trim()) form.append("hearingDate", input.hearingDate.trim());
  if (input.note?.trim()) form.append("note", input.note.trim());
  appendFiles(form, "files", files);
  return apiRequest(`/cases/${encodeURIComponent(ref)}/updates`, { method: "POST", body: form });
}
