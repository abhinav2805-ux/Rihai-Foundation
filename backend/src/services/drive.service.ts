import { createSign, randomUUID } from "node:crypto";
import { env } from "../config/env";
import { AppError, unavailable } from "../utils/errors";

/**
 * Two ways into Google Drive:
 * - a service account (read only) for documents uploaded before this backend;
 * - the foundation's own Google account (OAuth, scope drive.file) for new uploads. A service account has
 *   no storage of its own, so it cannot upload. drive.file sees only what this app created.
 */
let cached: { token: string; expires: number } | null = null;

const b64 = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");

async function accessToken(): Promise<string> {
  if (!env.drive)
    throw unavailable("drive_off", "Older documents are in Google Drive: add the Google service account to backend/.env to open them");
  if (cached && cached.expires > Date.now() + 60_000) return cached.token;
  const now = Math.floor(Date.now() / 1000);
  const unsigned = `${b64({ alg: "RS256", typ: "JWT" })}.${b64({
    iss: env.drive.email,
    scope: "https://www.googleapis.com/auth/drive.readonly",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  })}`;
  const signature = createSign("RSA-SHA256").update(unsigned).sign(env.drive.privateKey, "base64url");
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${unsigned}.${signature}` }),
    signal: AbortSignal.timeout(10_000),
  });
  const data = (await res.json()) as { access_token?: string; expires_in?: number };
  if (!data.access_token) throw new AppError(502, "drive_auth", "Google Drive sign-in failed. Check the service account settings.");
  cached = { token: data.access_token, expires: Date.now() + (data.expires_in ?? 3600) * 1000 };
  return data.access_token;
}

async function drive(path: string) {
  const res = await fetch(`https://www.googleapis.com/drive/v3/${path}`, {
    headers: { Authorization: `Bearer ${await accessToken()}` },
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new AppError(502, "drive_error", "The file could not be read from Google Drive");
  return res;
}

export async function readDriveFile(id: string): Promise<Buffer> {
  if (env.driveUpload) {
    const own = await asUser(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(id)}?alt=media`);
    if (own.ok) return Buffer.from(await own.arrayBuffer());
    // 404: an older file that this app did not create. The service account can read those.
    if (own.status !== 404 || !env.drive) throw await driveFailure("read", own);
  }
  const res = await drive(`files/${encodeURIComponent(id)}?alt=media&supportsAllDrives=true`);
  return Buffer.from(await res.arrayBuffer());
}

export type DriveFile = { id: string; name: string; mimeType: string; createdTime: string };

export async function listDriveFolder(folderId: string): Promise<DriveFile[]> {
  if (!/^[A-Za-z0-9_-]+$/.test(folderId)) return [];
  const params = new URLSearchParams({
    q: `'${folderId}' in parents and trashed = false`,
    fields: "files(id,name,mimeType,createdTime)",
    pageSize: "100",
    supportsAllDrives: "true",
    includeItemsFromAllDrives: "true",
  });
  const data = (await (await drive(`files?${params}`)).json()) as { files?: DriveFile[] };
  return data.files ?? [];
}

let userCached: { token: string; expires: number } | null = null;

function uploadSettings() {
  if (!env.driveUpload)
    throw unavailable("storage_off", "File uploads are not set up: run npm run drive:setup in backend");
  return env.driveUpload;
}

export async function userToken(): Promise<string> {
  const settings = uploadSettings();
  if (userCached && userCached.expires > Date.now() + 60_000) return userCached.token;
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({
      grant_type: "refresh_token",
      client_id: settings.clientId,
      client_secret: settings.clientSecret,
      refresh_token: settings.refreshToken,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  const data = (await res.json()) as { access_token?: string; expires_in?: number; error?: string };
  if (!data.access_token) {
    console.error("Google Drive sign-in failed:", data.error ?? res.status);
    throw new AppError(502, "drive_auth", "Google Drive sign-in failed. Run npm run drive:setup again.");
  }
  userCached = { token: data.access_token, expires: Date.now() + (data.expires_in ?? 3600) * 1000 };
  return data.access_token;
}

async function asUser(url: string, init: { method?: string; body?: RequestInit["body"]; type?: string } = {}) {
  return fetch(url, {
    method: init.method ?? "GET",
    body: init.body,
    headers: {
      Authorization: `Bearer ${await userToken()}`,
      ...(init.type ? { "Content-Type": init.type } : {}),
    },
    signal: AbortSignal.timeout(30_000),
  });
}

async function driveFailure(action: string, res: Response) {
  console.error(`Google Drive ${action} failed (${res.status}):`, (await res.text()).slice(0, 300));
  return new AppError(502, "drive_error", "Google Drive did not accept the request. Please try again.");
}

const folders = new Map<string, Promise<string>>();

/** The sub-folder for one kind of document, created on first use inside the upload folder. */
function subFolder(name: string): Promise<string> {
  let folder = folders.get(name);
  if (!folder) {
    folder = findOrCreateFolder(name, uploadSettings().folderId);
    folders.set(name, folder);
    folder.catch(() => folders.delete(name));
  }
  return folder;
}

async function findOrCreateFolder(name: string, parent: string): Promise<string> {
  const quoted = name.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
  const params = new URLSearchParams({
    q: `name = '${quoted}' and '${parent}' in parents and mimeType = 'application/vnd.google-apps.folder' and trashed = false`,
    fields: "files(id)",
    pageSize: "1",
  });
  const found = await asUser(`https://www.googleapis.com/drive/v3/files?${params}`);
  if (!found.ok) throw await driveFailure("folder search", found);
  const existing = ((await found.json()) as { files?: { id: string }[] }).files?.[0];
  if (existing) return existing.id;

  const made = await asUser("https://www.googleapis.com/drive/v3/files?fields=id", {
    method: "POST",
    type: "application/json",
    body: JSON.stringify({ name, parents: [parent], mimeType: "application/vnd.google-apps.folder" }),
  });
  if (!made.ok) throw await driveFailure("folder create", made);
  return ((await made.json()) as { id: string }).id;
}

/** Saves a private file. No sharing permission is added, so only the account and people it shares the folder with can open it. */
export async function uploadToDrive(folder: string, name: string, mime: string, data: Buffer) {
  const boundary = `rihai-${randomUUID()}`;
  const metadata = JSON.stringify({ name, parents: [await subFolder(folder)] });
  const body = Buffer.concat([
    Buffer.from(
      `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadata}\r\n` +
        `--${boundary}\r\nContent-Type: ${mime}\r\n\r\n`
    ),
    data,
    Buffer.from(`\r\n--${boundary}--`),
  ]);
  const res = await asUser("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink", {
    method: "POST",
    type: `multipart/related; boundary=${boundary}`,
    body,
  });
  if (!res.ok) throw await driveFailure("upload", res);
  const saved = (await res.json()) as { id: string; webViewLink?: string };
  return { id: saved.id, url: saved.webViewLink ?? `https://drive.google.com/file/d/${saved.id}/view` };
}

/** Only used to undo an upload when the rest of the request failed. */
export async function deleteFromDrive(id: string) {
  const res = await asUser(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(id)}`, { method: "DELETE" });
  if (!res.ok && res.status !== 404) throw await driveFailure("delete", res);
}
