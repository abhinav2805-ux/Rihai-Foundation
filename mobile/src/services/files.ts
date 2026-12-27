import * as DocumentPicker from "expo-document-picker";
import { Directory, File, Paths } from "expo-file-system";
import * as IntentLauncher from "expo-intent-launcher";
import * as Sharing from "expo-sharing";
import { Platform } from "react-native";

import { ApiError, authHeaders } from "@/services/api";
import { API_URL } from "@/services/config";
import type { Attachment } from "@/types";

/** The server enforces the same limits. */
export const MAX_FILES = 5;
const MAX_FILE_BYTES = 5 * 1024 * 1024;

const downloads = () => new Directory(Paths.cache, "documents");
const previews = () => new Directory(Paths.cache, "previews");
const draftFiles = () => new Directory(Paths.document, "case-draft");

function safeName(name: string) {
  return name.replace(/[/\\?%*:|"<>]/g, "_");
}

function pathId(path: string) {
  const parts = path.split("/").filter(Boolean);
  return safeName(parts[parts.length - 1] || "file");
}

/** Copies a chosen file into app storage so a saved draft can still open it later. */
export async function keepDraftFile(file: Attachment): Promise<Attachment> {
  if (Platform.OS === "web") return file;
  try {
    draftFiles().create({ idempotent: true, intermediates: true });
    const target = new File(draftFiles(), `${Date.now()}-${file.name}`);
    await new File(file.uri).copy(target);
    return { ...file, uri: target.uri, file: undefined, size: target.size || file.size };
  } catch (cause) {
    if (__DEV__) console.error("Could not keep the chosen file", cause);
    throw fileReadError();
  }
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
    // Expo Go cannot read the picker's cache copy. Keep the content:// URI instead.
    copyToCacheDirectory: false,
  });
  if (result.canceled) return { files: current, error: null };

  const picked = await Promise.all(result.assets.map((asset) => chosenFile(asset)));
  const allowed = picked.filter((file) => file.size <= MAX_FILE_BYTES);
  const kept = keepForDraft ? await Promise.all(allowed.map((file) => keepDraftFile(file))) : allowed;
  const files = [...current, ...kept].slice(0, MAX_FILES);

  let error: string | null = null;
  if (allowed.length < picked.length) error = "Each file must be 5 MB or smaller.";
  else if (current.length + allowed.length > MAX_FILES) error = `Up to ${MAX_FILES} files.`;
  return { files, error };
}

export async function appendFiles(form: FormData, field: string, files: Attachment[]) {
  for (const item of files) {
    try {
      if (Platform.OS === "web") {
        // The browser picker gives a real File. expo-file-system is not available on web.
        if (!item.file) throw fileReadError();
        form.append(field, item.file, item.name);
        continue;
      }
      // React Native cannot build a Blob from bytes. expo/fetch sends any part that has bytes(),
      // using its name and type. bytes() reads the content:// URI that Expo Go can open.
      const bytes = await new File(item.uri).bytes();
      const part = { name: item.name, type: item.mimeType, bytes: async () => bytes };
      form.append(field, part as unknown as Blob);
    } catch (cause) {
      if (__DEV__) console.error("Could not read the upload file", cause);
      throw fileReadError();
    }
  }
}

function fileReadError() {
  return new ApiError("Could not read this file", 0, "file_read");
}

async function chosenFile(asset: DocumentPicker.DocumentPickerAsset): Promise<Attachment> {
  const name = asset.name.replace(/\s+/g, "_");
  const mimeType = asset.mimeType ?? "application/octet-stream";
  if (Platform.OS === "web") {
    return { uri: asset.uri, name, mimeType, size: asset.size ?? asset.file?.size ?? 0, file: asset.file };
  }
  try {
    const source = new File(asset.uri);
    let size = asset.size && asset.size > 0 ? asset.size : source.size;
    // content:// size can be 0 until the file is read. bytes() also fails if Expo Go cannot open it.
    if (size <= 0) size = (await source.bytes()).byteLength;
    if (size <= 0) throw fileReadError();
    return { uri: asset.uri, name, mimeType, size };
  } catch (cause) {
    if (__DEV__) console.error("Could not read the chosen file", cause);
    throw fileReadError();
  }
}

/** Drive files from before this server live under the case; every other file uses `/files/:id`. */
export function caseFilePath(fileId: string, caseRef: string) {
  return fileId.startsWith("drive_")
    ? `/cases/${caseRef}/drive-documents/${fileId.slice("drive_".length)}`
    : `/files/${fileId}`;
}

let opening: { path: string; done: Promise<void> } | null = null;

/** Documents are private, so they are downloaded with the session token and then opened. */
export function openDocument(path: string, name: string, mimeType: string): Promise<void> {
  // A second tap waits for the first one instead of starting another download and viewer.
  if (opening) {
    return opening.path === path ? opening.done : Promise.reject(new Error("Another file is still opening."));
  }
  const done = fetchAndShow(path, name, mimeType).finally(() => {
    opening = null;
  });
  opening = { path, done };
  return done;
}

async function fetchAndShow(path: string, name: string, mimeType: string) {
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
    const target = new File(downloads(), `${pathId(path)}-${safeName(name)}`);
    uri = (await File.downloadFileAsync(url, target, { headers: authHeaders(), idempotent: true }))
      .uri;
  } catch {
    throw failed;
  }
  await showFile(uri, name, mimeType);
}

/** Opens the file in the phone's viewer. Sharing is only the fallback, and the way on iOS. */
export async function showFile(uri: string, name: string, mimeType: string) {
  if (Platform.OS === "android") {
    try {
      await IntentLauncher.startActivityAsync("android.intent.action.VIEW", {
        data: new File(uri).contentUri,
        type: mimeType,
        flags: 1, // FLAG_GRANT_READ_URI_PERMISSION: the viewer may read this one file.
      });
      return;
    } catch (cause) {
      // Usually no app on the phone opens this kind of file.
      if (__DEV__) console.warn("Could not open a viewer", cause);
    }
  }
  await Sharing.shareAsync(uri, { mimeType, dialogTitle: name });
}

/** Loads a private file with the session. The caller must drop the URI when the screen closes. */
export async function loadPrivateFile(path: string, fileId: string, name: string): Promise<string> {
  const url = `${API_URL}${path}`;
  const failed = new Error("Could not open the file. Please try again.");
  if (Platform.OS === "web") {
    const response = await fetch(url, { headers: authHeaders() });
    if (!response.ok) throw failed;
    return URL.createObjectURL(await response.blob());
  }
  try {
    previews().create({ idempotent: true, intermediates: true });
    const target = new File(previews(), `${safeName(fileId)}-${safeName(name)}`);
    return (await File.downloadFileAsync(url, target, { headers: authHeaders(), idempotent: true })).uri;
  } catch {
    throw failed;
  }
}

export function dropPrivateFile(uri: string | null) {
  if (!uri) return;
  if (Platform.OS === "web") {
    URL.revokeObjectURL(uri);
    return;
  }
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
    // A leftover preview is removed on sign-out.
  }
}

/** Removes opened documents from the phone, so the next person to sign in cannot see them. */
export function clearDownloads() {
  if (Platform.OS === "web") return;
  try {
    if (downloads().exists) downloads().delete();
    if (previews().exists) previews().delete();
  } catch {
    // The system clears the cache on its own if this fails.
  }
}
