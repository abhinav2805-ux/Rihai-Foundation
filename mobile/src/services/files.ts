import * as DocumentPicker from "expo-document-picker";
import { Directory, File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { Platform } from "react-native";

import { authHeaders } from "@/services/api";
import { API_URL } from "@/services/config";
import type { Attachment } from "@/types";

/** The server enforces the same limits. */
export const MAX_FILES = 5;
const MAX_FILE_BYTES = 5 * 1024 * 1024;

const downloads = () => new Directory(Paths.cache, "documents");
const draftFiles = () => new Directory(Paths.document, "case-draft");

/** Copies a chosen file into app storage so a saved draft can still open it later. */
export async function keepDraftFile(file: Attachment): Promise<Attachment> {
  if (Platform.OS === "web") return file;
  draftFiles().create({ idempotent: true, intermediates: true });
  const target = new File(draftFiles(), `${Date.now()}-${file.name}`);
  await new File(file.uri).copy(target);
  return { ...file, uri: target.uri, file: undefined };
}

export function clearDraftFiles() {
  if (Platform.OS === "web") return;
  try {
    if (draftFiles().exists) draftFiles().delete();
  } catch {
    // A leftover copy is removed the next time a draft is cleared.
  }
}

/** Lets the user choose photos or PDFs and adds them to the ones already chosen. */
export async function pickDocuments(
  current: Attachment[],
  keepForDraft = false,
  multiple = true
): Promise<{ files: Attachment[]; error: string | null }> {
  const result = await DocumentPicker.getDocumentAsync({
    type: ["image/*", "application/pdf"],
    multiple,
    copyToCacheDirectory: true,
  });
  if (result.canceled) return { files: current, error: null };

  const picked = result.assets.map((asset) => ({
    uri: asset.uri,
    name: asset.name.replace(/\s+/g, "_"),
    mimeType: asset.mimeType ?? "application/octet-stream",
    size: asset.size ?? 0,
    file: asset.file,
  }));
  const allowed = picked.filter((file) => file.size <= MAX_FILE_BYTES);
  const kept = keepForDraft
    ? await Promise.all(allowed.map((file) => keepDraftFile(file).catch(() => file)))
    : allowed;
  const files = [...current, ...kept].slice(0, MAX_FILES);

  let error: string | null = null;
  if (allowed.length < picked.length) error = "Each file must be 5 MB or smaller.";
  else if (current.length + allowed.length > MAX_FILES) error = `Up to ${MAX_FILES} files.`;
  return { files, error };
}

export function appendFiles(form: FormData, field: string, files: Attachment[]) {
  for (const item of files) {
    try {
      if (Platform.OS === "web") {
        // The browser picker gives a real File. expo-file-system is not available on web.
        if (!item.file) throw new Error("The chosen file is not available.");
        form.append(field, item.file, item.name);
        continue;
      }
      // Expo SDK 58 fetch accepts a Blob or a File with bytes(), not { uri, name, type }.
      form.append(field, new File(item.uri), item.name);
    } catch (cause) {
      if (__DEV__) console.error("Could not attach the upload file", cause);
      throw cause;
    }
  }
}

/** Documents are private, so they are downloaded with the session token and then opened. */
export async function openDocument(path: string, name: string, mimeType: string) {
  const url = `${API_URL}${path}`;
  const failed = new Error("Could not open the file. Please try again.");

  if (Platform.OS === "web") {
    const response = await fetch(url, { headers: authHeaders() });
    if (!response.ok) throw failed;
    const link = document.createElement("a");
    link.href = URL.createObjectURL(await response.blob());
    link.download = name;
    link.click();
    URL.revokeObjectURL(link.href);
    return;
  }

  let uri: string;
  try {
    downloads().create({ idempotent: true, intermediates: true });
    const target = new File(downloads(), name.replace(/[/\\?%*:|"<>]/g, "_"));
    uri = (await File.downloadFileAsync(url, target, { headers: authHeaders(), idempotent: true }))
      .uri;
  } catch {
    throw failed;
  }
  await Sharing.shareAsync(uri, { mimeType, dialogTitle: name });
}

/** Removes opened documents from the phone, so the next person to sign in cannot see them. */
export function clearDownloads() {
  if (Platform.OS === "web") return;
  try {
    if (downloads().exists) downloads().delete();
  } catch {
    // The system clears the cache on its own if this fails.
  }
}
