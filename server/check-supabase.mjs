import { postgresTLS } from "./postgres-tls.mjs";
import { existsSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import pg from "pg";

export function configIssues(env) {
  const issues = [];
  const url = env.VITE_SUPABASE_URL;
  const key = env.VITE_SUPABASE_PUBLISHABLE_KEY;
  const db = env.NESVIST_PG_URL;
  if (env.NESVIST_DB) issues.push("Clear NESVIST_DB before using Postgres.");
  if (!url || !/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(url))
    issues.push("Set VITE_SUPABASE_URL to the hosted Supabase project URL.");
  if (!key?.startsWith("sb_publishable_"))
    issues.push(
      "Set VITE_SUPABASE_PUBLISHABLE_KEY to a public publishable key.",
    );
  if (!db || !/^postgres(ql)?:\/\//.test(db) || !URL.canParse(db))
    issues.push("Set NESVIST_PG_URL to the server-only Postgres pooler URI.");
  else if (url && URL.canParse(url)) {
    const user = decodeURIComponent(new URL(db).username);
    if (
      user.startsWith("postgres.") &&
      user.slice(9) !== new URL(url).hostname.split(".")[0]
    )
      issues.push(
        "The pooler username and Supabase URL identify different projects.",
      );
  }
  return issues;
}

export async function checkSchema(db) {
  const { rows } = await db.query(`
    SELECT table_name FROM information_schema.tables
    WHERE table_schema='nesvist' AND table_type='BASE TABLE'`);
  const tables = new Set(rows.map((row) => row.table_name));
  const required = [
    "users",
    "listings",
    "matches",
    "runs",
    "access",
    "state",
    "credits",
    "payments",
    "cvs",
    "suggestions",
    "traffic",
  ];
  const missing = required.filter((name) => !tables.has(name));
  if (missing.length)
    throw Error("Missing NESVIST tables: " + missing.join(", "));
  await db.query("SELECT auth_id,email,data FROM nesvist.users LIMIT 0");
  const bucket = await db.query(`
    SELECT id FROM storage.buckets
    WHERE id='documents' AND public=false AND file_size_limit=8000000`);
  if (!bucket.rows.length)
    throw Error("Check the private documents bucket migration.");
  const policies = await db.query(`
    SELECT policyname, cmd FROM pg_policies
    WHERE schemaname='storage' AND tablename='objects' AND 'authenticated'=ANY(roles)`);
  for (const [name, cmd] of [
    ["read", "SELECT"],
    ["upload", "INSERT"],
    ["delete", "DELETE"],
  ]) {
    if (
      !policies.rows.some(
        (p) => p.policyname === "nesvist_" + name && p.cmd === cmd,
      )
    )
      throw Error("Missing documents policy: " + name);
  }
}

// Only initialize a fresh project. Never take over an existing bucket or schema.
export async function initializeProject(db) {
  await db.query("BEGIN");
  try {
    const { rows } = await db.query(`
      SELECT 1 WHERE to_regnamespace('nesvist') IS NOT NULL
        OR EXISTS (SELECT 1 FROM storage.buckets WHERE id='documents')
        OR EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='storage'
          AND tablename='objects' AND policyname LIKE 'nesvist_%')`);
    if (rows.length)
      throw Error(
        "Existing schema, bucket or policies. Inspect before continuing.",
      );
    for (const name of ["202612290001_nesvist", "202612290002_documents"]) {
      const file = new URL(
        "../supabase/migrations/" + name + ".sql",
        import.meta.url,
      );
      const sql = readFileSync(file, "utf8").trim();
      if (!sql.startsWith("begin;") || !sql.endsWith("commit;"))
        throw Error("Unexpected migration format");
      // Both files share this transaction so a storage failure rolls back the schema.
      await db.query(sql.slice(6, -7));
    }
    await checkSchema(db);
    await db.query("COMMIT");
  } catch (error) {
    await db.query("ROLLBACK");
    throw error;
  }
}

async function main() {
  if (existsSync(".env.local")) process.loadEnvFile(".env.local");
  const issues = configIssues(process.env);
  if (issues.length) {
    console.error(issues.join("\n"));
    process.exitCode = 1;
    return;
  }
  const client = new pg.Client({
    connectionString: process.env.NESVIST_PG_URL,
    connectionTimeoutMillis: 10000,
    statement_timeout: 10000,
    ssl: postgresTLS(process.env.NESVIST_PG_URL),
  });
  try {
    await client.connect();
    if (process.argv.includes("--initialize")) {
      await initializeProject(client);
      console.log("Both migrations applied.");
    }
    await client.query("BEGIN READ ONLY");
    await checkSchema(client);
    await client.query("ROLLBACK");
    console.log(
      "Postgres tables, documents bucket and expected policy names found. Test live sign-in and isolation separately.",
    );
  } finally {
    await client.end();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  main().catch((error) => {
    console.error(
      /^(Existing schema|Missing |Check the private)/.test(error.message)
        ? error.message
        : "Supabase check failed. Verify connection settings and migrations.",
    );
    process.exitCode = 1;
  });
