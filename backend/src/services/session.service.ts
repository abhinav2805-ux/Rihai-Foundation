import { one, query, type Db, pool } from "../config/db";
import { env } from "../config/env";
import { newToken, sha256Hex } from "../utils/crypto";
import type { Role } from "./user.service";

export type Auth = {
  tokenHash: string;
  phone: string;
  accountId: string | null; // null: number verified by OTP but not registered yet
  role: Role | null;
  approval: string | null;
};

export async function createSession(accountId: string | null, phone: string, db: Db = pool): Promise<string> {
  const token = newToken();
  const staff = accountId
    ? (await db.query<{ role: string }>("select role from accounts where id = $1", [accountId])).rows[0]?.role === "staff"
    : false;
  await db.query(
    `insert into sessions (token_hash, account_id, phone, expires_at) values ($1, $2, $3, now() + make_interval(days => $4))`,
    [sha256Hex(token), accountId, phone, staff ? env.teamSessionDays : env.sessionDays]
  );
  return token;
}

export async function findSession(token: string): Promise<Auth | null> {
  const tokenHash = sha256Hex(token);
  const row = await one(
    `select s.account_id, s.phone, s.last_seen_at, a.role, a.approval, p.phone as person_phone,
            (a.deleted_at is not null or p.deleted_at is not null or a.approval = 'suspended') as blocked
     from sessions s
     left join accounts a on a.id = s.account_id
     left join people p on p.id = a.person_id
     where s.token_hash = $1 and s.expires_at > now()`,
    [tokenHash]
  );
  if (!row || row.blocked) return null;
  if (Date.now() - row.last_seen_at.getTime() > 3_600_000) {
    await query("update sessions set last_seen_at = now() where token_hash = $1", [tokenHash]);
  }
  return {
    tokenHash,
    phone: row.person_phone ?? row.phone,
    accountId: row.account_id,
    role: row.role,
    approval: row.approval,
  };
}

export const endSession = (tokenHash: string) => query("delete from sessions where token_hash = $1", [tokenHash]);
