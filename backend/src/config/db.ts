import { Pool, types, type PoolClient, type QueryResultRow } from "pg";
import { env } from "./env";

types.setTypeParser(1082, (v) => v); // date stays "YYYY-MM-DD" (no timezone shifting)
types.setTypeParser(1700, (v) => Number(v)); // numeric (money, distances)
types.setTypeParser(20, (v) => Number(v)); // bigint (counts)

export const pool = new Pool({
  connectionString: env.databaseUrl,
  max: env.dbPoolMax,
  // Keep the connection. Dropping it after a short pause forces a new DNS lookup,
  // and the first lookup after idle sometimes fails even though the next one works.
  idleTimeoutMillis: 0,
  connectionTimeoutMillis: 15_000,
  keepAlive: true,
  keepAliveInitialDelayMillis: 10_000,
});

pool.on("error", (err) => console.error("Database connection error:", err.message));

export type Db = Pick<PoolClient, "query">;

const DB_RETRY_ATTEMPTS = 6;
const DB_RETRY_DELAYS_MS = [250, 500, 1000, 1500, 2000];
const UNREACHABLE = new Set([
  "ECONNREFUSED",
  "ENOTFOUND",
  "ETIMEDOUT",
  "ECONNRESET",
  "EAI_AGAIN",
  "EHOSTUNREACH",
  "ENETUNREACH",
  "EPIPE",
  "57P01",
  "08000",
  "08001",
  "08003",
  "08004",
  "08006",
  "08007",
  "53300",
]);

export function isDatabaseUnreachable(error: unknown) {
  const code = (error as { code?: string }).code;
  const message = (error as { message?: string }).message ?? "";
  return (
    (!!code && UNREACHABLE.has(code)) ||
    /timeout exceeded when trying to connect|getaddrinfo|connection terminated|connection error|socket hang up|EAI_AGAIN|ENOTFOUND/i.test(
      message
    )
  );
}

async function withRetry<T>(work: () => Promise<T>): Promise<T> {
  let last: unknown;
  for (let attempt = 1; attempt <= DB_RETRY_ATTEMPTS; attempt++) {
    try {
      return await work();
    } catch (error) {
      last = error;
      if (!isDatabaseUnreachable(error) || attempt === DB_RETRY_ATTEMPTS) throw error;
      const delay = DB_RETRY_DELAYS_MS[attempt - 1] ?? DB_RETRY_DELAYS_MS[DB_RETRY_DELAYS_MS.length - 1];
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
  throw last;
}

export async function query<T extends QueryResultRow = any>(sql: string, params: unknown[] = []): Promise<T[]> {
  const result = await withRetry(() => pool.query<T>(sql, params));
  return result.rows;
}

export async function one<T extends QueryResultRow = any>(sql: string, params: unknown[] = []): Promise<T | null> {
  return (await query<T>(sql, params))[0] ?? null;
}

/** One transaction. `actor` is recorded in the audit log as the person who made the change. */
export async function transaction<T>(actor: string | null, work: (client: PoolClient) => Promise<T>): Promise<T> {
  return withRetry(async () => {
    const client = await pool.connect();
    try {
      await client.query("begin");
      if (actor) await client.query("select set_config('app.account_id', $1, true)", [actor]);
      const result = await work(client);
      await client.query("commit");
      return result;
    } catch (error) {
      await client.query("rollback").catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  });
}

/** Fails fast at startup when the database is unreachable or the migration has not been run. */
export async function connectDatabase() {
  const row = await one<{ ok: boolean }>(
    `select exists (select 1 from information_schema.columns
       where table_schema = 'public' and table_name = 'sessions' and column_name = 'phone') as ok`
  );
  if (!row?.ok) throw new Error("The database is not up to date. Run: npm run migrate");
}
