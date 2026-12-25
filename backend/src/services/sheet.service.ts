/**
 * Keeps members the same in the old Google Sheet and the database while both apps are in use.
 * - A sign-up or new PIN here is also written to the Sheet, so the old app accepts it.
 * - A member who signed up in the old app is copied here, with their matters (sheet-import.service.ts).
 * PINs are never stored as typed. The Sheet keeps the old app's format: base64(SHA-256("salt:pin")).
 * Without real SMS codes (no OTP provider set up) a PIN already in the Sheet is never changed: otherwise anyone
 * who can reach a development server could take over a live account.
 * Turned on by SHEET_ID; a failure is logged and never stops a sign-up or sign-in.
 */
import { createHash, randomUUID } from "node:crypto";
import { env } from "../config/env";
import { one } from "../config/db";
import { userToken } from "./drive.service";
import type { Role } from "./user.service";

export const MEMBER_ROLES: readonly string[] = ["client", "advocate", "volunteer", "trainee"] satisfies Role[];
export const ROLE_TAB: Partial<Record<Role, string>> = { advocate: "Advocates", volunteer: "Volunteers", trainee: "Trainees" };

export const sheetOn = () => !!(env.sheetId && env.driveUpload);

export const legacyPinHash = (pin: string, salt: string) =>
  createHash("sha256").update(`${salt}:${pin}`, "utf8").digest("base64");

export type Row = Record<string, string> & { _row: string };
type Value = string | boolean | Date;

async function sheets<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${env.sheetId}/values${path}`, {
    method: init.method ?? "GET",
    headers: { Authorization: `Bearer ${await userToken()}`, "Content-Type": "application/json" },
    body: init.body ? JSON.stringify(init.body) : undefined,
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`Google Sheets answered ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return (await res.json()) as T;
}

const a1 = (tab: string, cells = "") => `'${tab}'${cells && `!${cells}`}`;
const range = (tab: string, cells = "") => `/${encodeURIComponent(a1(tab, cells))}`;

export async function readTab(tab: string): Promise<{ header: string[]; rows: Row[] }> {
  const data = await sheets<{ values?: string[][] }>(range(tab));
  const [header = [], ...body] = data.values ?? [];
  const rows = body.map((cells, i) => {
    const row = Object.fromEntries(header.map((name, k) => [name, String(cells[k] ?? "")])) as Row;
    row._row = String(i + 2);
    return row;
  });
  return { header, rows };
}

/** Text is marked as text, so a name or PIN hash starting with "=" or "+" can never become a formula. */
function cell(value: Value | undefined) {
  if (value === undefined || value === "") return "";
  if (typeof value === "boolean") return value;
  if (value instanceof Date) {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }).format(value);
    return parts.replace(",", "");
  }
  return `'${value}`;
}

async function append(tab: string, header: string[], record: Record<string, Value>) {
  await sheets(`${range(tab, "A1")}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`, {
    method: "POST",
    body: { values: [header.map((name) => cell(record[name]))] },
  });
}

/** Changes some cells of one row in a single request, so a PIN hash is never left with the wrong salt. */
async function setCells(tab: string, header: string[], row: string, values: Record<string, string>) {
  const data = Object.entries(values).flatMap(([name, value]) => {
    const at = header.indexOf(name);
    if (at < 0) return [];
    const column = (at >= 26 ? String.fromCharCode(64 + Math.floor(at / 26)) : "") + String.fromCharCode(65 + (at % 26));
    return [{ range: a1(tab, `${column}${row}`), values: [[cell(value)]] }];
  });
  await sheets(":batchUpdate", { method: "POST", body: { valueInputOption: "USER_ENTERED", data } });
}

/** Call after a sign-up or a new PIN, while the PIN is still at hand. */
export async function mirrorMember(accountId: string, pin: string): Promise<void> {
  if (!sheetOn()) return;
  try {
    const m = await one(
      `select a.user_code, a.role, a.approval, a.created_at, p.phone, p.full_name, p.language,
              coalesce(d.name, p.district_other) as district, s.name as state,
              v.occupation, v.hours_per_week, v.skills, t.college, t.course,
              ap.enrollment_no, ap.batch_year, bs.name as bar_state,
              (select f.drive_url from id_documents i join files f on f.id = i.file_id
                where i.account_id = a.id order by i.created_at desc limit 1) as id_url,
              (select min(c.agreed_at) from consents c where c.account_id = a.id and c.kind like '%\\_agreement') as agreed_at
         from accounts a
         join people p on p.id = a.person_id
         left join districts d on d.id = p.district_id
         left join states s on s.code = coalesce(d.state_code, p.state_code)
         left join volunteer_profiles v on v.account_id = a.id
         left join trainee_profiles t on t.account_id = a.id
         left join advocate_profiles ap on ap.account_id = a.id
         left join states bs on bs.code = ap.bar_council_state
        where a.id = $1`,
      [accountId]
    );
    if (!m || m.role === "staff") return;

    const salt = randomUUID();
    const hash = legacyPinHash(pin, salt);
    const users = await readTab("Users");
    const found = users.rows.find((r) => r.Phone === m.phone && r.Role === m.role);
    if (found) {
      if (!env.sms.ready) {
        console.warn("Sheet PIN left unchanged: SMS codes are not set up on this server.");
        return;
      }
      await setCells("Users", users.header, found._row, { PinHash: hash, Salt: salt, NewPin: "" });
      return;
    }

    const common = {
      UserId: m.user_code,
      Created: m.created_at as Date,
      Name: m.full_name,
      Phone: m.phone,
      State: m.state ?? "",
      District: m.district ?? "",
    };
    // The role's own tab first: a Users row is what makes the member able to sign in.
    const tab = ROLE_TAB[m.role as Role];
    if (tab) {
      const { header, rows } = await readTab(tab);
      if (!rows.some((r) => r.UserId === m.user_code)) {
        await append(tab, header, {
          ...common,
          Approved: false,
          IdCardFile: m.id_url ?? "",
          AgreedAt: (m.agreed_at as Date | null) ?? "",
          Occupation: m.occupation ?? "",
          Hours: m.hours_per_week ?? "",
          Skills: (m.skills ?? []).join(", "),
          College: m.college ?? "",
          Course: m.course ?? "",
          BarCouncilState: m.bar_state ?? "",
          EnrollmentNo: m.enrollment_no ?? "",
          BatchYear: m.batch_year ? String(m.batch_year) : "",
        });
      }
    }
    await append("Users", users.header, {
      ...common,
      Role: m.role,
      Language: m.language ?? "",
      PinHash: hash,
      Salt: salt,
      Verified: true,
    });
  } catch (error) {
    console.error("Sheet update failed:", (error as Error).message);
  }
}

/** The roles this number has in the old app. Empty when the Sheet is off or cannot be read. */
export async function sheetRoles(phone: string): Promise<{ role: Role; hasPin: boolean }[]> {
  if (!sheetOn()) return [];
  try {
    const { rows } = await readTab("Users");
    return rows
      .filter((r) => r.Phone === phone && MEMBER_ROLES.includes(r.Role ?? ""))
      .map((r) => ({ role: r.Role as Role, hasPin: !!(r.PinHash && r.Salt) }));
  } catch (error) {
    console.error("Could not read roles from the Sheet:", (error as Error).message);
    return [];
  }
}
