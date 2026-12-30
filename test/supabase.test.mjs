import test from "node:test";
import assert from "node:assert/strict";

import { PGlite } from "@electric-sql/pglite";
import pg from "pg";
import {
  checkSchema,
  configIssues,
  initializeProject,
} from "../server/check-supabase.mjs";

const config = {
  VITE_SUPABASE_URL: "https://example.supabase.co",
  VITE_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_fixture",
  NESVIST_PG_URL:
    "postgresql://postgres.example:fixture@test.invalid:6543/postgres",
};

test("Supabase setup flags incomplete and mixed project settings", () => {
  assert.deepEqual(configIssues(config), []);
  assert.equal(configIssues({ NESVIST_DB: "local" }).length, 4);
  assert.equal(
    configIssues({ ...config, VITE_SUPABASE_URL: "https://other.supabase.co" })
      .length,
    1,
  );
});

test("Supabase migrations, verified profile linking and private document access", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec(`
    create role anon;
    create role authenticated;
    create schema storage;
    create schema auth;
    create function auth.uid() returns uuid language sql as
      $$ select current_setting('test.uid')::uuid $$;
    create function storage.foldername(text) returns text[] language sql as
      $$ select string_to_array($1, '/') $$;
    create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint);
    create table storage.objects(bucket_id text,name text);
    alter table storage.objects enable row level security;
    grant usage on schema storage,auth to authenticated;
    grant select,insert,delete on storage.objects to authenticated;
  `);
  // pg uses the simple query protocol for multi-statement SQL scripts.
  const client = {
    query: (text) => (text.includes(";") ? db.exec(text) : db.query(text)),
  };
  await initializeProject(client);
  await assert.rejects(initializeProject(client), /Existing schema/);
  await checkSchema(db);
  const first = "11111111-1111-4111-8111-111111111111";
  const second = "22222222-2222-4222-8222-222222222222";
  Object.assign(process.env, config, { NESVIST_DB: "" });
  const query = async (text, values) => {
    const result = await db.query(text, values);
    return { ...result, rowCount: result.affectedRows };
  };
  t.mock.method(pg.Pool.prototype, "query", query);
  t.mock.method(pg.Pool.prototype, "connect", async () => ({
    query,
    release() {},
  }));
  const request = globalThis.fetch;
  const user = { id: first, email: "Member@example.org" };
  t.mock.method(globalThis, "fetch", async () => Response.json(user));
  const { accountFor } = await import("../server/supabase.mjs");
  await db.exec(
    "insert into nesvist.users(email,data) values ('member@example.org','saved')",
  );
  assert.equal(await accountFor("fixture"), null);
  user.email_confirmed_at = new Date().toISOString();
  assert.equal((await accountFor("fixture")).data, "saved");
  assert.equal((await accountFor("fixture")).auth_id, first);
  user.id = second;
  assert.ok(!(await accountFor("fixture")));
  user.email = "demo-member@example.org";
  assert.equal((await accountFor("fixture")).data, "{}");

  const { activeUsers } = await import("../server/discover.mjs");
  await db.query("update nesvist.users set data='{}' where auth_id=$1", [
    first,
  ]);
  assert.ok((await activeUsers()).some((row) => row.email === user.email));
  const { listFor } = await import("../server/match.mjs");
  await db.exec(
    `insert into nesvist.listings(info) values ('{"title":"example"}'), ('{"live":true,"title":"Open internship","type":4}')`,
  );
  assert.equal((await listFor(user.email, {})).length, 1);

  await t.test(
    "app API keeps profiles and administrator reports separate",
    async (t) => {
      process.env.ADMIN_EMAIL = "member@example.org";
      process.env.NESVIST_MODE = "app";
      process.env.OPENAI_API_KEY = "";
      const { default: app } = await import("../api/[action].mjs");
      const server = await new Promise((resolve) => {
        const listener = app.listen(0, "127.0.0.1", () => resolve(listener));
      });
      t.after(() => server.close());
      async function post(action, body = {}) {
        const response = await request(
          "http://127.0.0.1:" + server.address().port + "/api/" + action,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: "Bearer fixture",
            },
            body: JSON.stringify(body),
          },
        );
        return { status: response.status, result: await response.json() };
      }
      assert.equal((await post("load")).result.authId, second);
      const data = { profile: { Name: "Maya", Skills: "Design" }, goals: [4] };
      assert.deepEqual((await post("save", data)).result, {});
      assert.deepEqual((await post("load")).result.data, data);
      assert.ok(
        (
          await post("save", {
            docs: [{ path: first + "/cv.pdf", size: 50, name: "cv" }],
          })
        ).result.error,
      );
      assert.equal((await post("analytics")).status, 403);
      assert.deepEqual(
        (await post("visit", { page: "Dashboard", start: true })).result,
        { ok: true },
      );
      user.id = first;
      user.email = process.env.ADMIN_EMAIL;
      assert.deepEqual((await post("load")).result.data, {});
      assert.equal((await post("analytics")).result.areas[0].visits, 1);
    },
  );

  await db.exec(`set role authenticated; set test.uid = '${first}';
    insert into storage.objects values ('documents','${first}/cv.pdf');`);
  await assert.rejects(
    db.exec(
      `insert into storage.objects values ('documents','${second}/cv.pdf')`,
    ),
    /row-level security/,
  );
  await db.exec(`set test.uid = '${second}'; delete from storage.objects;`);
  assert.equal(
    (await db.query("select * from storage.objects")).rows.length,
    0,
  );
  await db.exec(`set test.uid = '${first}'`);
  assert.equal(
    (await db.query("select * from storage.objects")).rows.length,
    1,
  );
});
