/**
 * Connects the backend to Google Drive once.
 *   npm run drive:setup -- "C:\path\to\client_secret_xxx.json"
 * The file is the "Desktop app" OAuth client downloaded from Google Cloud. A browser opens, you sign in
 * with the foundation's Google account, and the values are written to backend/.env. No secret is printed.
 */
import { spawn } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";
import dotenv from "dotenv";

const ENV_FILE = path.resolve(__dirname, "../../.env");
const FOLDER_NAME = "Rihai App Uploads - TEST";
const SCOPE = "https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/spreadsheets";
const WAIT_MS = 5 * 60_000;

dotenv.config({ path: ENV_FILE, quiet: true });

function client(): { id: string; secret: string } {
  const file = process.argv[2];
  if (file) {
    const data = JSON.parse(readFileSync(path.resolve(file), "utf8")) as {
      installed?: { client_id?: string; client_secret?: string };
    };
    const { client_id: id, client_secret: secret } = data.installed ?? {};
    if (!id || !secret) throw new Error('That file is not a "Desktop app" OAuth client.');
    return { id, secret };
  }
  const { GOOGLE_OAUTH_CLIENT_ID: id, GOOGLE_OAUTH_CLIENT_SECRET: secret } = process.env;
  if (!id || !secret) throw new Error("Give the path of the downloaded client_secret JSON file.");
  return { id, secret };
}

function openBrowser(url: string) {
  const [command, args] =
    process.platform === "win32"
      ? ["rundll32", ["url.dll,FileProtocolHandler", url]]
      : process.platform === "darwin"
        ? ["open", [url]]
        : ["xdg-open", [url]];
  spawn(command as string, args as string[], { stdio: "ignore", detached: true }).on("error", () => {}).unref();
}

/** Google sends the sign-in result back to a one-time address on this computer. */
function signIn(clientId: string) {
  const state = randomBytes(16).toString("hex");
  const verifier = randomBytes(48).toString("base64url");
  return new Promise<{ code: string; redirect: string; verifier: string }>((resolve, reject) => {
    let redirect = "";
    const server = createServer((req, res) => {
      const got = new URL(req.url ?? "/", redirect).searchParams;
      if (got.get("state") !== state) return void res.writeHead(404).end();
      const code = got.get("code");
      res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
      res.end(code ? "Google Drive is connected. You can close this tab." : "Sign-in was cancelled.");
      clearTimeout(timer);
      server.close();
      if (code) resolve({ code, redirect, verifier });
      else reject(new Error(`Sign-in was not completed: ${got.get("error")}`));
    });
    const timer = setTimeout(() => {
      server.close();
      reject(new Error("No sign-in within 5 minutes. Run the command again."));
    }, WAIT_MS);
    server.listen(0, "127.0.0.1", () => {
      redirect = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
      const url = `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({
        client_id: clientId,
        redirect_uri: redirect,
        response_type: "code",
        scope: SCOPE,
        access_type: "offline",
        prompt: "consent",
        state,
        code_challenge: createHash("sha256").update(verifier).digest("base64url"),
        code_challenge_method: "S256",
      })}`;
      console.log(`Sign in with the foundation's Google account. If no browser opens, open this address:\n${url}\n`);
      openBrowser(url);
    });
  });
}

async function google<T>(url: string, init: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(`Google answered ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return (await res.json()) as T;
}

/** Keeps the upload folder from an earlier run; otherwise creates it. */
async function uploadFolder(token: string) {
  const headers = { Authorization: `Bearer ${token}` };
  const current = process.env.GOOGLE_DRIVE_FOLDER_ID;
  if (current) {
    const res = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(current)}?fields=id,trashed`, { headers });
    if (res.ok && !((await res.json()) as { trashed?: boolean }).trashed) return current;
  }
  // drive.file can only write inside folders this app made, so a folder made by hand will not work.
  const made = await google<{ id: string }>("https://www.googleapis.com/drive/v3/files?fields=id", {
    method: "POST",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({ name: FOLDER_NAME, mimeType: "application/vnd.google-apps.folder" }),
  });
  return made.id;
}

function saveEnv(values: Record<string, string>) {
  const lines = existsSync(ENV_FILE) ? readFileSync(ENV_FILE, "utf8").split(/\r?\n/) : [];
  while (lines.length && !lines[lines.length - 1]) lines.pop();
  for (const [key, value] of Object.entries(values)) {
    const line = `${key}=${value}`;
    const at = lines.findIndex((l) => l.startsWith(`${key}=`));
    if (at >= 0) lines[at] = line;
    else lines.push(line);
  }
  writeFileSync(ENV_FILE, `${lines.join("\n")}\n`);
}

async function setup() {
  const { id, secret } = client();
  const { code, redirect, verifier } = await signIn(id);
  const tokens = await google<{ access_token: string; refresh_token?: string }>("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      client_id: id,
      client_secret: secret,
      redirect_uri: redirect,
      code_verifier: verifier,
    }),
  });
  if (!tokens.refresh_token) throw new Error("Google did not return a refresh token. Run the command again.");
  const folder = await uploadFolder(tokens.access_token);
  saveEnv({
    FILE_STORAGE: "drive",
    GOOGLE_OAUTH_CLIENT_ID: id,
    GOOGLE_OAUTH_CLIENT_SECRET: secret,
    GOOGLE_OAUTH_REFRESH_TOKEN: tokens.refresh_token,
    GOOGLE_DRIVE_FOLDER_ID: folder,
  });
  console.log(`Done. Uploads will go to the Drive folder "${FOLDER_NAME}".`);
  console.log("Next: npm run migrate, then restart npm run dev.");
}

setup().catch((error) => {
  console.error("Drive setup failed:", (error as Error).message);
  process.exitCode = 1;
});
