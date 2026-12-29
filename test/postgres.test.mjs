import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import pg from "pg";
import { migrate } from "../server/migrate.mjs";

test("migrate to private Postgres, retain IDs and balances, exclude authentication secrets", async (t) => {
  Object.assign(process.env, {
    NODE_ENV: "test",
    NESVIST_DB: ":memory:",
    NESVIST_PG_URL: "postgres://test.invalid/example",
  });
  const source = (await import("../server/sqlite.mjs")).db;
  source.exec(`CREATE TABLE traffic(day text,page text,views integer,visits integer);
    INSERT INTO users(email,pass,data,token) VALUES('member@example.org','secret','{}','private'),('demo-1',NULL,'{}','demo');
    INSERT INTO listings(id,info) VALUES(1004,'{"live":true,"title":"Grant","type":2,"url":"https://example.org/grant"}');
    INSERT INTO credits(email,amount,ref) VALUES('member@example.org',3,'pack');`);
  const db = new PGlite();
  t.after(async () => {
    source.close();
    await db.close();
  });
  await db.exec("create role anon;create role authenticated;");
  await db.exec(
    readFileSync("supabase/migrations/202612290001_nesvist.sql", "utf8"),
  );
  const result = await migrate(source, db);
  assert.equal(result.users, 1);
  await assert.rejects(migrate(source, db), /not empty/);
  assert.equal(
    (await db.query("select token from nesvist.users")).rows[0].token,
    null,
  );
  const query = async (text, values) => {
    const result = await db.query(text, values);
    return { ...result, rowCount: result.affectedRows };
  };
  t.mock.method(pg.Pool.prototype, "query", query);
  t.mock.method(pg.Pool.prototype, "connect", async () => ({
    query,
    release() {},
  }));
  process.env.NESVIST_DB = "";
  const { sql, transaction } = await import("../server/db.mjs");
  const { catalog } = await import("../server/access.mjs");
  const { record, report } = await import("../server/traffic.mjs");
  const { balance, addCredits } = await import("../server/credits.mjs");
  const user = "member@example.org";
  const { list, access } = await catalog(user, {}, false);
  assert.equal(list[0].id, 1004);
  assert.equal(access.credits, 5);
  await assert.rejects(
    transaction(async () => {
      await addCredits(user, -1, "debit");
      throw Error("rollback");
    }),
    /rollback/,
  );
  assert.equal(await balance(user), 5);
  assert.equal(
    (await sql("INSERT INTO listings(info) VALUES(?) RETURNING id").get("{}"))
      .id,
    1005,
  );
  const visit = { headers: {}, body: { page: "Homepage", start: true } };
  await record(visit);
  await record(visit);
  assert.equal((await report(7)).areas[0].views, 2);
});
