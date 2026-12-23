import { Pool, types, type PoolClient, type QueryResultRow } from "pg";
import { env } from "./env";

types.setTypeParser(1082, (v) => v); // date stays "YYYY-MM-DD" (no timezone shifting)
types.setTypeParser(1700, (v) => Number(v)); // numeric (money, distances)
types.setTypeParser(20, (v) => Number(v)); // bigint (counts)

export const pool = new Pool({
  connectionString: env.databaseUrl,
  max: env.dbPoolMax,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 15_000,
});

pool.on("error", (err) => console.error("Database connection error:", err.message));

export type Db = Pick<PoolClient, "query">;

export async function query<T extends QueryResultRow = any>(sql: string, params: unknown[] = []): Promise<T[]> {
  const result = await pool.query<T>(sql, params);
  return result.rows;
}

export async function one<T extends QueryResultRow = any>(sql: string, params: unknown[] = []): Promise<T | null> {
  return (await query<T>(sql, params))[0] ?? null;
}

/** One transaction. `actor` is recorded in the audit log as the person who made the change. */
export async function transaction<T>(actor: string | null, work: (client: PoolClient) => Promise<T>): Promise<T> {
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
}

/** Fails fast at startup when the database is unreachable or the migration has not been run. */
export async function connectDatabase() {
  const row = await one<{ ok: boolean }>(
    `select exists (select 1 from information_schema.columns
       where table_schema = 'public' and table_name = 'sessions' and column_name = 'phone') as ok`
  );
  if (!row?.ok) throw new Error("The database is not up to date. Run: npm run migrate");
}
