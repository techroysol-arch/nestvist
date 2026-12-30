import { postgresTLS } from "./postgres-tls.mjs";
import { AsyncLocalStorage } from "node:async_hooks";
import { existsSync } from "node:fs";
import pg from "pg";

if (
  existsSync(".env.local") &&
  !process.env.VERCEL &&
  !process.env.NODE_TEST_CONTEXT &&
  process.env.NODE_ENV !== "test"
)
  process.loadEnvFile(".env.local");
const url = process.env.NESVIST_PG_URL;
if (url && process.env.NESVIST_DB && !process.env.NODE_TEST_CONTEXT)
  throw Error("Choose NESVIST_PG_URL or NESVIST_DB, not both.");

export const postgres = !!url && !process.env.NESVIST_DB;
if (process.env.VERCEL && !postgres)
  throw Error("Configure NESVIST_PG_URL before enabling the app");
const scope = new AsyncLocalStorage();
const local = postgres ? null : await import("./sqlite.mjs");
export const db = local?.db;
const pool = postgres
  ? new pg.Pool({
      connectionString: url,
      max: 3,
      idleTimeoutMillis: 10000,
      connectionTimeoutMillis: 10000,
      allowExitOnIdle: true,
      ssl: postgresTLS(process.env.NESVIST_PG_URL),
    })
  : null;
pool?.on("error", (e) => console.error("Database connection lost", e.code));
export const closePool = () => pool?.end();

export function pgStatement(text) {
  let i = 0;
  const ignore = text.includes("INSERT OR IGNORE INTO");
  const query = text
    .replace("INSERT OR IGNORE INTO", "INSERT INTO")
    .replace(
      /\b(FROM|INTO|UPDATE|JOIN) (users|listings|matches|access|runs|state|payments|credits|cvs|suggestions|traffic)\b/gi,
      "$1 nesvist.$2",
    )
    .replaceAll("?", () => "$" + ++i);
  return (
    query +
    (ignore ? " ON CONFLICT DO NOTHING" : "") +
    (/^INSERT INTO nesvist\.(runs|cvs)\b/i.test(query) ? " RETURNING id" : "")
  );
}
export function sql(text) {
  if (!postgres) return local.sql(text);
  const query = pgStatement(text);
  async function execute(args) {
    const result = await (scope.getStore() || pool).query(query, args);
    for (const field of result.fields)
      if (field.dataTypeID === 20 || field.dataTypeID === 1700)
        for (const row of result.rows)
          if (row[field.name] != null)
            row[field.name] = Number(row[field.name]);
    return result;
  }
  return {
    get: async (...args) => (await execute(args)).rows[0],
    all: async (...args) => (await execute(args)).rows,
    run: async (...args) => {
      const result = await execute(args);
      return { changes: result.rowCount, lastInsertRowid: result.rows[0]?.id };
    },
  };
}
let pending = Promise.resolve();
export async function transaction(work) {
  if (scope.getStore()) return work();
  if (!postgres) {
    const run = pending.then(() =>
      scope.run(db, async () => {
        db.exec("BEGIN IMMEDIATE");
        try {
          const result = await work();
          db.exec("COMMIT");
          return result;
        } catch (e) {
          db.exec("ROLLBACK");
          throw e;
        }
      }),
    );
    pending = run.catch(() => {});
    return run;
  }
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    // Serialize short ledger operations across serverless instances.
    await client.query("SELECT pg_advisory_xact_lock(834029)");
    const result = await scope.run(client, work);
    await client.query("COMMIT");
    return result;
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
}
