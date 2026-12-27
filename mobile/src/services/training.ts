import { apiRequest } from "@/services/api";
import { API_URL } from "@/services/config";
import { appendFiles } from "@/services/files";
import type { Attachment } from "@/types";

export type TrainingRole = "volunteer" | "trainee";

export type TrainingDay = {
  day: number;
  state: "done" | "open" | "tomorrow" | "no_video" | "locked";
  title: string | null;
  durationSeconds: number | null;
  watchedSeconds: number;
};

export type TrainingTest = {
  /** The day this test comes after. */
  no: number;
  state: "passed" | "open" | "tomorrow" | "limit" | "locked";
  last: { score: number; total: number; passed: boolean } | null;
};

export type Training = {
  role: TrainingRole;
  approved: boolean;
  name: string;
  district: string | null;
  state: string | null;
  days: TrainingDay[];
  tests: TrainingTest[];
  passPercent: number;
  complete: boolean;
  certificate: { no: string; issued: string } | null;
  card: { idNo: string; issued: string; validTill: string; aadhaar4: string | null } | null;
  hasPhoto: boolean;
};

export type TrainingVideo = {
  day: number;
  done: boolean;
  title: string;
  youtubeId: string;
  durationSeconds: number;
  watchedSeconds: number;
};

export type TestPaper = { attemptId: string; no: number; questions: { id: string; question: string; options: string[] }[] };
export type TestResult = { score: number; total: number; passed: boolean; training: Training };

export const getTraining = () => apiRequest<Training>("/member/training");
export const getTrainingDay = (day: number) => apiRequest<TrainingVideo>(`/member/training/days/${day}`);
export const reportWatching = (day: number, position: number) =>
  apiRequest<{ watchedSeconds: number; done: boolean }>(`/member/training/days/${day}/progress`, { method: "POST", body: { position } });
export const startTest = (no: number) => apiRequest<TestPaper>(`/member/training/tests/${no}/start`, { method: "POST" });
export const submitTest = (attemptId: string, answers: Record<string, number>) =>
  apiRequest<TestResult>(`/member/training/attempts/${attemptId}`, { method: "POST", body: { answers } });

export const getCardPhoto = async () => (await apiRequest<{ photo: string | null }>("/member/photo")).photo;
export async function saveCardPhoto(photo: Attachment) {
  const form = new FormData();
  await appendFiles(form, "photo", [photo]);
  return apiRequest<{ saved: boolean }>("/member/photo", { method: "POST", body: form });
}

/** The page the QR code opens. It says whether a card or certificate is genuine. */
export const verifyUrl = (no: string) => `${API_URL.replace(/\/api\/?$/, "")}/verify/${no.replace(/\//g, "-")}`;

// ---------- Team ----------

export type TeamTraining = {
  role: TrainingRole;
  days: number;
  tests: number[];
  minQuestions: number;
  videos: {
    id: string;
    day: number;
    language: string;
    district: string | null;
    title: string;
    youtubeId: string;
    durationSeconds: number;
  }[];
  questions: { id: string; testNo: number; language: string; question: string; options: string[]; answer: number }[];
  members: {
    id: string;
    name: string;
    district: string | null;
    language: string | null;
    daysDone: number;
    testsPassed: number;
    certified: boolean;
  }[];
};

export const getTeamTraining = (role: TrainingRole) => apiRequest<TeamTraining>(`/admin/training?role=${role}`);
export const addTrainingVideo = (body: {
  role: TrainingRole;
  day: number;
  language: string;
  title: string;
  link: string;
  durationSeconds: number;
  state?: string;
  district?: string;
}) => apiRequest<TeamTraining>("/admin/training/videos", { method: "POST", body });
export const addTrainingQuestion = (body: {
  role: TrainingRole;
  testNo: number;
  language: string;
  question: string;
  options: string[];
  answer: number;
}) => apiRequest<TeamTraining>("/admin/training/questions", { method: "POST", body });
export const removeTrainingItem = (kind: "videos" | "questions", id: string) =>
  apiRequest<TeamTraining>(`/admin/training/${kind}/${id}/remove`, { method: "POST" });
