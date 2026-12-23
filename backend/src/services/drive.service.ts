import { createSign } from "node:crypto";
import { env } from "../config/env";
import { AppError, unavailable } from "../utils/errors";

/** Read-only access to the documents that are still in Google Drive (uploaded before this backend). */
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
