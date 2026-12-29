import { DatabaseSync } from "node:sqlite";

import { tmpdir } from "node:os";

export const db = new DatabaseSync(
  process.env.NESVIST_DB || tmpdir() + "/nesvist.local",
);
db.exec(`PRAGMA busy_timeout=5000;
CREATE TABLE IF NOT EXISTS users(email TEXT PRIMARY KEY,pass TEXT,token TEXT,expires INTEGER,data TEXT,code TEXT,until INTEGER);
CREATE INDEX IF NOT EXISTS active_session ON users(token) WHERE token IS NOT NULL;
CREATE TABLE IF NOT EXISTS listings(id INTEGER PRIMARY KEY, info TEXT);
CREATE TABLE IF NOT EXISTS matches(email TEXT,listing INTEGER,score INTEGER,reason TEXT,PRIMARY KEY(email,listing));
CREATE TABLE IF NOT EXISTS runs(id INTEGER PRIMARY KEY,started INTEGER,finished INTEGER,ok INTEGER,summary TEXT);
CREATE TABLE IF NOT EXISTS access(email TEXT PRIMARY KEY, extra INTEGER DEFAULT 0, unlocked TEXT DEFAULT '[]');
CREATE TABLE IF NOT EXISTS state(name TEXT PRIMARY KEY,value INTEGER);
CREATE TABLE IF NOT EXISTS credits(id INTEGER PRIMARY KEY,email TEXT NOT NULL,amount INTEGER NOT NULL,ref TEXT NOT NULL UNIQUE,at INTEGER);
CREATE INDEX IF NOT EXISTS credits_email ON credits(email);
CREATE TABLE IF NOT EXISTS payments(ref TEXT PRIMARY KEY,email TEXT NOT NULL,credits INTEGER,price INTEGER,currency TEXT,status TEXT,at INTEGER);
CREATE INDEX IF NOT EXISTS payments_email ON payments(email);
CREATE TABLE IF NOT EXISTS cvs(id INTEGER PRIMARY KEY AUTOINCREMENT,email TEXT NOT NULL,role TEXT,brief TEXT,contact TEXT,content TEXT,created INTEGER);
CREATE INDEX IF NOT EXISTS cvs_email ON cvs(email);
CREATE TABLE IF NOT EXISTS suggestions(id INTEGER PRIMARY KEY AUTOINCREMENT,email TEXT NOT NULL,info TEXT,url TEXT,loads INTEGER,status TEXT,note TEXT,at INTEGER);
CREATE INDEX IF NOT EXISTS suggestions_email ON suggestions(email);
CREATE INDEX IF NOT EXISTS suggestions_status ON suggestions(status);`);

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
column("users", "google_sub", "TEXT");
db.exec(
  "CREATE UNIQUE INDEX IF NOT EXISTS users_google_sub ON users(google_sub)",
);
column("users", "matchkey", "TEXT"); // profile and listings behind stored AI matches
db.exec(`CREATE UNIQUE INDEX IF NOT EXISTS listings_url ON listings(url);
CREATE INDEX IF NOT EXISTS listings_slug ON listings(slug);`);

export const sql = (q) => db.prepare(q);
