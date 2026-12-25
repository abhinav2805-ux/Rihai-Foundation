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

export async function getCaseReview(ref: string) {
  return apiRequest<{ id: string | null; summary: string | null; status: string | null }>(
    `/member/cases/${encodeURIComponent(ref)}/review`
  );
}

export async function saveCaseReview(ref: string, summary: string, files: Attachment[] = []) {
  const form = new FormData();
  form.append("summary", summary);
  await appendFiles(form, "review", files.slice(0, 1));
  return apiRequest(`/member/cases/${encodeURIComponent(ref)}/review`, { method: "POST", body: form });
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
  await appendFiles(form, "files", files);
  return apiRequest(`/cases/${encodeURIComponent(ref)}/updates`, { method: "POST", body: form });
}

export function acceptSathiAgreement() {
  return apiRequest<{ agreed: boolean }>("/member/agreement", { method: "POST", body: { agree: true } });
}
