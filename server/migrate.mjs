// Run once against an empty, already migrated Supabase schema. Never copy secrets.
import { postgresTLS } from "./postgres-tls.mjs";
import { DatabaseSync } from "node:sqlite";
import { tmpdir } from "node:os";
import { pathToFileURL } from "node:url";
import { existsSync } from "node:fs";
import pg from "pg";

const fields = {
  users: "email,data,matchkey",
  listings: "id,info,url,slug,seen",
  matches: "email,listing,score,reason",
  runs: "id,started,finished,ok,summary",
  access: "email,extra,unlocked",
  state: "name,value",
  credits: "id,email,amount,ref,at",
  payments: "ref,email,credits,price,currency,status,at",
  cvs: "id,email,role,brief,contact,content,created",
  suggestions: "id,email,info,url,loads,status,note,at",
  traffic: "day,page,views,visits",
};
export async function migrate(source, client) {
  const counts = {};
  source.exec("BEGIN");
  try {
    if (client) {
      await client.query("BEGIN");
      await client.query(
        "LOCK TABLE " +
          Object.keys(fields)
            .map((t) => "nesvist." + t)
            .join(",") +
          " IN ACCESS EXCLUSIVE MODE",
      );
    }
    for (const [name, columns] of Object.entries(fields)) {
      if (
        client &&
        (await client.query("SELECT 1 FROM nesvist." + name + " LIMIT 1")).rows
          .length
      )
        throw Error("Target is not empty. Import cancelled.");
      const condition =
        name === "users"
          ? " WHERE instr(email,'@')>0 AND pass IS NOT NULL"
          : columns.split(",").includes("email")
            ? " WHERE email IN (SELECT email FROM users WHERE instr(email,'@')>0 AND pass IS NOT NULL)"
            : name === "runs"
              ? " WHERE finished IS NOT NULL"
              : "";
      const rows = source
        .prepare("SELECT " + columns + " FROM " + name + condition)
        .all();
      counts[name] = rows.length;
      if (!client) continue;
      const keys = columns.split(",");
      for (const row of rows) {
        const values = keys.map((k) => row[k]);
        await client.query(
          "INSERT INTO nesvist." +
            name +
            "(" +
            columns +
            ") VALUES(" +
            keys.map((_, i) => "$" + (i + 1)).join(",") +
            ")",
          values,
        );
      }
      if (keys.includes("id")) {
        const next = rows.reduce(
          (n, r) => Math.max(n, r.id + 1),
          name === "listings" ? 1000 : 1,
        );
        await client.query(
          "ALTER TABLE nesvist." +
            name +
            " ALTER COLUMN id RESTART WITH " +
            next,
        );
      }
    }
    if (client) await client.query("COMMIT");
    return counts;
  } catch (error) {
    if (client) await client.query("ROLLBACK");
    throw error;
  } finally {
    source.exec("ROLLBACK");
  }
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  if (existsSync(".env.local")) process.loadEnvFile(".env.local");
  const apply = process.argv.includes("--apply");
  if (apply && !process.env.NESVIST_PG_URL)
    throw Error("Missing NESVIST_PG_URL");
  const source = new DatabaseSync(
    process.env.NESVIST_DB || tmpdir() + "/nesvist.local",
    { readOnly: true },
  );
  const client = apply
    ? new pg.Client({
        connectionString: process.env.NESVIST_PG_URL,
        ssl: postgresTLS(process.env.NESVIST_PG_URL),
      })
    : null;
  try {
    if (client) await client.connect();
    console.log(
      apply ? "Imported" : "Dry run only",
      await migrate(source, client),
    );
  } finally {
    source.close();
    await client?.end();
  }
}
