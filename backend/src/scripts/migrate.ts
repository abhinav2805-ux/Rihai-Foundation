import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { pool, query, one } from "../config/db";
import { env } from "../config/env";

/** Runs the SQL files in db/migrations that this database has not had yet. Safe to run again. */
async function migrate() {
  const dir = path.resolve(__dirname, "../../db/migrations");
  console.log(`Database: ${new URL(env.databaseUrl).hostname}`);
  await query("create table if not exists schema_migrations (name text primary key, run_at timestamptz not null default now())");
  await query("alter table schema_migrations enable row level security");

  // A database that already has the tables (set up from the Neon SQL editor) must not get them twice.
  const existing = await one<{ ok: boolean }>("select to_regclass('public.people') is not null as ok");
  if (existing?.ok) {
    await query(
      "insert into schema_migrations (name) values ('001_schema.sql'), ('002_seed_geography.sql') on conflict do nothing"
    );
  }
  const done = new Set((await query<{ name: string }>("select name from schema_migrations")).map((r) => r.name));

  for (const file of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
    if (done.has(file)) continue;
    console.log(`Running ${file} ...`);
    const client = await pool.connect();
    try {
      await client.query(readFileSync(path.join(dir, file), "utf8"));
      await client.query("insert into schema_migrations (name) values ($1)", [file]);
    } catch (error) {
      await client.query("rollback").catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  }
  console.log("Database is up to date.");
}

migrate()
  .catch((error) => {
    console.error("Migration failed:", (error as Error).message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
