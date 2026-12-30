import { test, after } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import express from "express";

const dir = mkdtempSync(join(tmpdir(), "nesvist-test-"));
const requests = [];
let failSearch = false;
const day = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
const item = (title, url, extra = {}) => ({
  title,
  organisation: "Acme Trust",
  url,
  place: "Kenya",
  funding: "Fully funded",
  field: "Climate",
  tags: ["climate", "energy"],
  eligibility: "Open to all",
  summary: "Summary.",
  deadline: day(30),
  ...extra,
});
let found = [];
// Stands in for the OpenAI Responses API.
const openai = createServer(async (req, res) => {
  let raw = "";
  for await (const c of req) raw += c;
  const body = JSON.parse(raw);
  requests.push(body);
  const output = [];
  let json;
  if (body.tools) {
    if (failSearch) {
      res.statusCode = 500;
      return res.end('{"error":{"message":"down"}}');
    }
    output.push({
      type: "web_search_call",
      action: { type: "search", sources: [{ url: "https://acme.org/climate?utm_source=x" }, { url: "https://acme.org/blocked" }, { url: "https://acme.org/gone" }] },
    });
    json = { opportunities: /for scholarships.*Africa/.test(body.instructions) ? found : [] };
  } else {
    const { opportunities } = JSON.parse(body.input);
    json = {
      matches: [
        ...opportunities.map((o, i) => ({ id: o.id, score: 150, eligible: i === 0, reason: "You fit." })),
        { id: 99999, score: 90, eligible: true, reason: "invented" },
      ],
    };
  }
  output.push({ type: "message", content: [{ type: "output_text", text: JSON.stringify(json) }] });
  res.end(JSON.stringify({ status: "completed", output }));
});
await new Promise((r) => openai.listen(0, "127.0.0.1", r));
Object.assign(process.env, {
  NESVIST_DB: join(dir, "test.db"),
  OPENAI_API_KEY: "test",
  HIMALAYAS: "off",
  OPENAI_BASE_URL: `http://127.0.0.1:${openai.address().port}`,
  SMTP_URL: "",
  NODE_ENV: "test",
});
const { sql } = await import("../server/db.mjs");
const { default: api } = await import("../api.mjs");
const { canonical, isPublic, visit } = await import("../server/links.mjs");
const { deadline, isDue, regions, runDiscovery } =
  await import("../server/discover.mjs");
const { plain, slug } = await import("../server/text.mjs");
const { isOpen, ruleScore } = await import("../server/match.mjs");
const app = express().use("/api", api);
const server = await new Promise((r) => {
  const s = app.listen(0, "127.0.0.1", () => r(s));
});
after(() => {
  server.close();
  openai.close();
  rmSync(dir, { recursive: true });
});

function client() {
  let cookie = "";
  return async (action, body = {}) => {
    const r = await fetch(`http://127.0.0.1:${server.address().port}/api/${action}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", cookie },
      body: JSON.stringify(body),
    });
    cookie = r.headers.get("set-cookie")?.split(";")[0] || cookie;
    return r.json();
  };
}
const read = async (url) =>
  url.endsWith("/blocked")
    ? { status: 403, body: "" }
    : url.endsWith("/gone")
      ? { status: 404, body: "" }
      : { status: 200, body: "Solar Futures Award apply" };
const run = () => runDiscovery({ read, log() {} });

test("source links are stripped from descriptions", () => {
  const cite = "([acme.org](https://www.acme.org/a?utm_source=openai#page=1))";
  assert.equal(plain(`Funded place. ${cite}`), "Funded place.");
  assert.equal(plain(`One. ${cite} Two.`), "One. Two.");
  assert.equal(plain("One. ([a.org](https://a.org/x), [b.org](https://b.org/y))"), "One.");
  assert.equal(plain("One. ([a.org](https://a.org/very-lo"), "One.");
  assert.equal(plain("See [the guide](https://a.org/x) first."), "See the guide first.");
  assert.equal(plain("Pays $6,000 (about €5,500) [net]."), "Pays $6,000 (about €5,500) [net].");
});

test("sign up, discover, then see tailored matches", async () => {
  const user = client();
  const email = "maya@example.com";
  await user("signup", { email });
  const { code } = sql("SELECT code FROM users WHERE email=?").get(email);
  assert.deepEqual(await user("verify", { email, code, password: "password1" }), { ok: true });
  await user("save", {
    profile: { Name: "Maya Secret", Interests: "Climate, Energy", Destinations: "Kenya" },
    goals: [0],
  });
  assert.ok((await user("load")).list.every((l) => !l.live), "samples show before discovery");

  found = [
    item("Climate Scholarship 2027", "https://acme.org/climate"),
    item("Solar Futures Award", "https://acme.org/solar"),
    item("Guarded Prize", "https://acme.org/blocked"),
    item("Invented Bursary", "https://acme.org/invented"),
    item("Gone Bursary", "https://acme.org/gone"),
    item("Past Bursary", "https://acme.org/climate", { deadline: day(-9) }),
    item("Insecure Solar Futures", "http://acme.org/insecure"),
  ];
  const result = await run();
  assert.deepEqual(result.kinds.Scholarship, { found: 7, added: 3, updated: 0, rejected: 4 });
  assert.equal(result.matched, 1);
  assert.ok(!JSON.stringify(requests).includes("Secret"), "names stay on the server");
  assert.ok(!JSON.stringify(requests).includes(email), "emails stay on the server");
  assert.match(requests[0].input, /climate/);

  const { list } = await user("load");
  assert.deepEqual(
    list.map((l) => l.title).sort(),
    ["Climate Scholarship 2027", "Guarded Prize", "Solar Futures Award"],
  );
  assert.deepEqual(list.map((l) => l.match.score).sort((a, b) => a - b), [20, 20, 99]);
  assert.ok(list.every((l) => l.match.ai));

  // The next edition replaces the listing and keeps its id.
  const { id } = list.find((l) => l.title.startsWith("Climate"));
  const member = await user("load");
  assert.deepEqual(await user("save", { ...member.data, saved: [id] }), {});
  const { calendar } = await user("calendar", { saved: [] });
  assert.match(calendar, /Climate Scholarship/);
  assert.doesNotMatch(calendar, /Solar Futures Award/);
  found = [item("Climate Scholarship 2028", "https://acme.org/climate-2028")];
  const again = await runDiscovery({ log() {}, read: async () => ({ status: 200, body: "climate scholarship" }) });
  assert.equal(again.kinds.Scholarship.updated, 1);
  const updated = (await user("load")).list.find((l) => l.id === id);
  assert.equal(updated.title, "Climate Scholarship 2028");

  // Unchanged input does not pay for another match.
  const before = requests.length;
  await user("match");
  assert.equal(requests.length, before);
});

test("account errors, sign in, password reset and saved picture", async () => {
  const user = client();
  const email = "sam@example.com", password = "password1";
  const code = () => sql("SELECT code FROM users WHERE email=?").get(email).code;
  assert.ok((await user("signup", { email: "nope" })).error);
  await user("signup", { email: " Sam@Example.com " });
  assert.ok((await user("verify", { email, code: "wrong", password })).error);
  assert.ok((await user("verify", { email, code: code(), password: "short" })).error);
  assert.ok((await user("verify", { email, code: code() })).error);
  await user("verify", { email, code: code(), password });
  assert.ok((await user("signup", { email })).error, "no second account");

  const avatar = "data:image/jpeg;base64,/9j/4AAQ";
  const profile = { Name: "Sam", Interests: "robotics" };
  assert.deepEqual(await user("save", { profile, goals: [1], avatar }), {});
  for (const bad of [
    { avatar: "https://evil.example/x.png" },
    { avatar: "data:image/svg+xml;base64,AAAA" },
    { avatar: "data:image/png;base64," + "A".repeat(200001) },
    { profile: null },
    { profile: { Name: "x".repeat(2001) } },
    { goals: [9] },
    { saved: 5 },
  ])
    assert.ok((await user("save", bad)).error, JSON.stringify(bad).slice(0, 60));

  await user("logout");
  assert.ok((await user("signin", { email, password: "incorrect" })).error);
  await user("signin", { email, password });
  assert.deepEqual((await user("load")).data, { profile, goals: [1], avatar });
  const before = requests.length;
  await user("match");
  assert.ok(requests.length > before);
  assert.ok(!JSON.stringify(requests).includes("/9j/4AAQ"), "pictures stay on the server");

  await user("forgot", { email });
  await user("reset", { email, code: code(), password: "password2" });
  assert.ok((await user("signin", { email, password })).error);
  assert.deepEqual(await user("signin", { email, password: "password2" }), { ok: true });
});

test("each profile edit rematches, up to ten an hour", async () => {
  const user = client();
  const email = "lee@example.com";
  await user("signup", { email });
  const { code } = sql("SELECT code FROM users WHERE email=?").get(email);
  await user("verify", { email, code, password: "password1" });
  const before = requests.length;
  let list;
  for (let i = 0; i < 12; i++) {
    await user("save", { profile: { Interests: "topic" + i }, goals: [0] });
    if (i === 2) assert.ok(!(await user("load")).list.some(l => l.match?.ai));
    ({ list } = await user("match"));
    if (i === 1) assert.ok(list.some((l) => l.match?.ai));
  }
  assert.equal(requests.length - before, 10);
  assert.ok(!list.some((l) => l.match?.ai), "stale AI scores are dropped");
});

test("demo visitors never trigger AI matching", async () => {
  const demo = client();
  await demo("load");
  const before = requests.length;
  const { list } = await demo("match");
  assert.equal(requests.length, before);
  assert.ok(list.some((l) => !l.live) && list.some((l) => l.live));
});

test("runs are weekly, retried after failure and never overlap", async () => {
  const now = Date.now();
  assert.equal((await isDue(now)), false);
  assert.equal((await isDue(now + 6 * 86400000)), false);
  assert.equal((await isDue(now + 8 * 86400000)), true);
  sql("DELETE FROM runs").run();
  failSearch = true;
  assert.equal((await run()).ok, false);
  failSearch = false;
  assert.equal((await isDue(now)), false);
  assert.equal((await isDue(now + 2 * 3600000)), true);
  sql("INSERT INTO runs(started) VALUES(?)").run(now);
  assert.equal(await run(), null);
});

test("link checks refuse private addresses", async () => {
  for (const ip of ["127.0.0.1", "10.1.1.1", "169.254.169.254", "192.168.0.1", "::1", "fd00::1", "::ffff:127.0.0.1"])
    assert.equal(isPublic(ip), false, ip);
  assert.equal(isPublic("8.8.8.8"), true);
  assert.equal(isPublic("2606:4700::1111"), true);
  for (const url of ["http://a.com", "https://127.0.0.1/", "https://[::1]/", "https://a.com:8443/", "https://localhost/", "nope"])
    assert.equal(canonical(url), null, url);
  assert.equal(canonical("https://A.com/x/?utm_source=q&id=1#top"), "https://a.com/x?id=1");
  assert.equal((await visit("https://localhost/")).status, 0);
});

test("deadlines, repeats, expiry and rule scores", () => {
  assert.equal(deadline(null), null);
  assert.equal(deadline("soon"), undefined);
  assert.equal(deadline("2027-02-31"), undefined);
  for (const timeZone of ["America/Los_Angeles", "Africa/Lagos", "Asia/Tokyo"])
    assert.equal(new Date(deadline("2027-03-01")).toLocaleDateString("en-CA", { timeZone }), "2027-03-01");
  assert.equal(isOpen({ date: Date.now() - 80000000 }), true, "open through the last day");
  assert.equal(isOpen({ date: Date.now() - 90000000 }), false);
  assert.equal(slug("Acme", "Fund 2027/28"), slug("ACME", "Fund 2028"));
  const now = Date.now();
  assert.equal(isOpen({ date: null }, now - 50 * 86400000), false);
  assert.equal(isOpen({ date: null }, now), true);
  const listing = { title: "Energy grant", type: 2, skill: "Energy", tags: [], place: "Kenya", fund: "Grant" };
  const fit = ruleScore({ goals: [2], profile: { Interests: "energy", Destinations: "Kenya" } }, listing);
  assert.ok(fit.score > ruleScore({ goals: [0], profile: { Interests: "music" } }, listing).score);
});
test("Africa is in every search and other regions within three weeks", () => {
  const days = [20816, 20817, 20818].map(regions);
  assert.ok(days.every((r) => r[0] === "Africa" && new Set(r).size === 3));
  assert.equal(new Set(days.flat()).size, 7);
});

test("Google login completes a pending signup and pins the verified identity", async (t) => {
  const {OAuth2Client}=await import("google-auth-library");
  const id="test.apps.googleusercontent.com";
  const previous=process.env.GOOGLE_CLIENT_ID;
  process.env.GOOGLE_CLIENT_ID=id;
  t.after(()=>{if(previous===undefined)delete process.env.GOOGLE_CLIENT_ID;else process.env.GOOGLE_CLIENT_ID=previous});
  const email="pending@gmail.com";
  const user=client();
  sql("INSERT INTO users(email,data,code) VALUES(?,'{}','unused')").run(email);
  t.mock.method(OAuth2Client.prototype,"verifyIdToken",async({idToken,audience})=>{
    assert.equal(audience,id);
    if(idToken==="bad")throw Error("bad credential");
    return {getPayload:()=>({email,sub:idToken,email_verified:idToken!=="unverified"})};
  });
  for(const credential of ["bad","unverified"]) assert.ok((await user("google",{credential})).error);
  assert.ok((await user("google",{credential:"correct"})).ok);
  assert.equal((await user("load")).user,email);
  assert.equal(sql("SELECT code FROM users WHERE email=?").get(email).code,null);
  assert.ok((await user("google",{credential:"other"})).error);
  assert.ok((await client()("google",{credential:"correct"})).ok);
});
