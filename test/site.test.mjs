import { test, after } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
Object.assign(process.env, {
  NESVIST_DB: ":memory:",
  SITE_URL: "https://example.org",
  ADMIN_EMAIL: "admin@example.org",
  OPENAI_API_KEY: "",
  NODE_ENV: "production",
  SMTP_URL: "",
});
const { productionApp } = await import("../server/web.mjs");
const { default: api } = await import("../api.mjs");
const { sql } = await import("../server/db.mjs");
const server = await new Promise((resolve) => {
  const s = productionApp(
    api,
    readFileSync(
      existsSync("dist/index.html") ? "dist/index.html" : "index.html",
      "utf8",
    ),
  ).listen(0, "127.0.0.1", () => resolve(s));
});
after(() => server.close());
const get = (path, opts) =>
  fetch("http://127.0.0.1:" + server.address().port + path, opts);
const post = (path, body = {}, cookie = "", headers = {}) =>
  get("/api/" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json", cookie, ...headers },
    body: JSON.stringify(body),
  });
test("public metadata, crawler responses and 404 status", async () => {
  const home = await get("/");
  const html = await home.text();
  assert.match(html, /rel="canonical" href="https:\/\/example.org\/"/);
  assert.match(html, /application\/ld\+json/);
  assert.match(html, /<h1>/);
  assert.ok(
    home.headers
      .get("content-security-policy")
      .includes("frame-ancestors 'none'"),
  );
  assert.match(
    home.headers.get("content-security-policy"),
    /frame-src [^;]*https:\/\/www\.youtube-nocookie\.com/,
  );
  assert.equal(home.headers.get("x-powered-by"), null);
  assert.match(
    await (await get("/robots.txt")).text(),
    /Sitemap: https:\/\/example.org\/sitemap.xml/,
  );
  assert.match(
    await (await get("/sitemap.xml")).text(),
    /<loc>https:\/\/example.org\/<\/loc>/,
  );
  for (const path of ["/missing", "/404.html", "/.env.local", "/api/missing"]) {
    const r = await get(path);
    assert.equal(r.status, 404);
    assert.match(r.headers.get("x-robots-tag"), /noindex/);
  }
  assert.equal((await get("/index.html", { redirect: "manual" })).status, 301);
});
test("traffic aggregates and administrator access", async () => {
  const load = await post("load");
  const cookie = load.headers.get("set-cookie").split(";")[0];
  assert.equal((await post("analytics")).status, 401);
  assert.equal((await post("analytics", {}, cookie)).status, 403);
  assert.equal((await post("publish", {}, cookie)).status, 403);
  assert.equal(
    (await post("visit", { page: "private text", start: true }, cookie)).status,
    400,
  );
  const view = { page: "Homepage", start: true };
  await post("visit", view, cookie);
  await post("visit", view, cookie, { dnt: "1" });
  await post("visit", { page: "Discovery", start: false }, cookie);
  sql(
    "INSERT INTO users(email,token,expires,data) VALUES('admin@example.org','testadmin',?,'{}')",
  ).run(Date.now() + 10000);
  const stats = await (
    await post("analytics", { days: 7 }, "nv=testadmin")
  ).json();
  assert.equal(stats.daily.length, 7);
  assert.equal(stats.daily.at(-1).views, 2);
  assert.equal(stats.daily.at(-1).visits, 1);
  assert.equal(stats.areas.length, 2);
});
test("origin, rate limit, and production email handling", async () => {
  assert.equal(
    (await post("load", {}, "", { origin: "https://example.net" })).status,
    403,
  );
  assert.match(
    (await (await post("signup", { email: "test@example.org" })).json()).error,
    /delivery/,
  );
  for (let i = 0; i < 20; i++) await post("signin", {});
  assert.equal((await post("signin", {})).status, 429);
});
