import { DatabaseSync } from "node:sqlite";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";

// Shell variables win over .env.local.
if (existsSync(".env.local")) process.loadEnvFile(".env.local");

export const db = new DatabaseSync(
  process.env.NESVIST_DB || tmpdir() + "/nesvist.local",
);
db.exec(`PRAGMA busy_timeout=5000;
CREATE TABLE IF NOT EXISTS users(email TEXT PRIMARY KEY,pass TEXT,token TEXT,expires INTEGER,data TEXT,code TEXT,until INTEGER);
CREATE INDEX IF NOT EXISTS active_session ON users(token) WHERE token IS NOT NULL;
CREATE TABLE IF NOT EXISTS listings(id INTEGER PRIMARY KEY, info TEXT);
CREATE TABLE IF NOT EXISTS matches(email TEXT,listing INTEGER,score INTEGER,reason TEXT,PRIMARY KEY(email,listing));
CREATE TABLE IF NOT EXISTS runs(id INTEGER PRIMARY KEY,started INTEGER,finished INTEGER,ok INTEGER,summary TEXT);`);

function column(table, name, type) {
  const exists = db
    .prepare(`PRAGMA table_info(${table})`)
    .all()
    .some((c) => c.name === name);
  if (!exists) db.exec(`ALTER TABLE ${table} ADD COLUMN ${name} ${type}`);
}
column("listings", "url", "TEXT"); // canonical link, used to spot repeats
column("listings", "slug", "TEXT"); // normalised organisation and title
column("listings", "seen", "INTEGER"); // last time discovery found it
column("users", "matchkey", "TEXT"); // profile and listings behind stored AI matches
db.exec(`CREATE UNIQUE INDEX IF NOT EXISTS listings_url ON listings(url);
CREATE INDEX IF NOT EXISTS listings_slug ON listings(slug);`);

export const sql = (q) => db.prepare(q);
