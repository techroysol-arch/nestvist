import { test, after } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";

const now = Math.floor(Date.now() / 1000);
const job = (slug, extra = {}) => ({
  title: "Job " + slug, companyName: "Co " + slug, excerpt: "Do things.", employmentType: "Full Time",
  seniority: ["Mid-level"], locationRestrictions: [], timezoneRestrictions: [], categories: ["Product-Design"],
  parentCategories: ["Design"], minSalary: 50000, maxSalary: 60000, currency: "USD", salaryPeriod: "annual",
  pubDate: now - 86400, expiryDate: now + 86400 * 20,
  applicationLink: `https://himalayas.app/companies/c/jobs/${slug}?utm_source=api`,
  guid: `https://himalayas.app/companies/c/jobs/${slug}`, ...extra,
});
let feed = [], status = 200;
const closed = new Set(), calls = [];
const board = createServer((req, res) => {
  calls.push(req.url);
  const one = req.url.match(/\/jobs\/([^/?]+)$/);
  res.statusCode = one && closed.has(one[1]) ? 410 : status;
  res.end(JSON.stringify(one ? { job: { expiryDate: now + 86400 * 20 } } : { jobs: feed }));
});
await new Promise((r) => board.listen(0, "127.0.0.1", r));
after(() => board.close());
Object.assign(process.env, { NESVIST_DB: ":memory:", HIMALAYAS: "", HIMALAYAS_BASE_URL: `http://127.0.0.1:${board.address().port}` });
const { sql } = await import("../server/db.mjs");
const { importJobs, jobsDue, searches } = await import("../server/jobs.mjs");
const { listFor } = await import("../server/match.mjs");
const { catalog } = await import("../server/access.mjs");
const { publishListing } = await import("../server/share.mjs");
const wanted = { interests: ["design"], countries: ["nigeria"] };
const run = () => importJobs(wanted, { pause: 0 });
const titles = async (data = {}) => (await listFor("a@b.co", data)).filter((l) => l.live).map((l) => l.title).sort();

test("searches follow interests and countries", () => {
  const all = searches(wanted);
  assert.ok(all.some(s=>s.includes("q=internship&worldwide=true")));
  assert.ok(all.some((s) => /q=design&worldwide=true/.test(s)) && all.some((s) => /country=nigeria/.test(s)));
  assert.ok(all.every((s) => s.includes("ai_training=hide")));
  assert.equal(searches({ interests: [], countries: [] }).length, 6);
});

test("imports, credits, limits and closes jobs", async () => {
  feed = [
    job("one"), job("kenya", { locationRestrictions: ["Kenya"] }),
    job("old", { pubDate: now - 86400 * 40 }), job("expired", { expiryDate: now - 5 }),
    job("fake", { applicationLink: "https://evil.example/x" }), job("script", { guid: "javascript:alert(1)" }),
    ...["a", "b", "c"].map((s) => job("same" + s, { companyName: "Busy Co" })),
  ];
  assert.equal((await jobsDue()), true);
  assert.equal((await run()).added, 4);
  assert.deepEqual([(await jobsDue()), (await jobsDue(Date.now() + 86400001))], [false, true]);
  assert.deepEqual((await titles()), ["Job kenya", "Job one", "Job samea", "Job sameb"]);

  const data = { profile: { Residence: "Nigeria", Interests: "product design" }, goals: [1] };
  const listings=await listFor("a@b.co",data);
  const [one, kenya] = ["Job one", "Job kenya"].map((t) => listings.find((l) => l.title === t));
  assert.equal(one.url, "https://himalayas.app/companies/c/jobs/one?utm_source=api", "apply link is unchanged");
  assert.deepEqual([one.source, one.sourceUrl, one.date, one.countries], ["Himalayas", "https://himalayas.app/companies/c/jobs/one", null, undefined]);
  assert.ok(one.match.score > 70 && kenya.match.score === 30);

  // The link stays visible for members and demo visitors, and costs nothing.
  sql("INSERT INTO users(email,data) VALUES('a@b.co','{}')").run();
  for (const email of ["a@b.co", "demo-1"])
    assert.ok((await catalog(email, data, false)).list.filter((l) => l.source).every((l) => l.url && !l.locked));
  assert.match((await publishListing({ id: one.id, title: "X", org: "Y", kind: "Job", place: "Z", url: "https://example.org/j" })).error, /not edited/);

  // Jobs missing from today's search are checked one by one.
  feed = [job("one")];
  closed.add("kenya");
  const next = await run();
  assert.deepEqual([next.added, next.updated, next.closed], [0, 1, 1]);
  assert.deepEqual((await titles()), ["Job one", "Job samea", "Job sameb"]);
  // Tracked jobs stay in the user's own records, marked as closed.
  assert.ok((await listFor("a@b.co", { saved: [kenya.id] })).find((l) => l.id === kenya.id).expires < Date.now());
});

test("a better source wins and rate limits stop the run", async () => {
  sql("INSERT INTO listings(info,url,slug,seen) VALUES(?,?,?,?)").run(
    JSON.stringify({ title: "Job direct", org: "Co direct", type: 1, live: true, date: null }), "https://direct.example/j", "co-direct|job-direct", Date.now());
  feed = [job("direct")];
  assert.equal((await run()).skipped, 1);
  status = 429;
  calls.length = 0;
  assert.equal((await run()).limited, true);
  assert.equal(calls.length, 1);
});

test("imported jobs do not use up match slots", async () => {
  sql("DELETE FROM listings").run();
  const add = (i, extra) =>
    sql("INSERT INTO listings(info,url,seen) VALUES(?,?,?)").run(
      JSON.stringify({ title: "design " + i, org: "O", type: 1, live: true, date: null, place: "Remote", fund: "", url: "https://x.example/" + i, ...extra }),
      "https://x.example/" + i, Date.now());
  for (let i = 0; i < 12; i++) add(i, { title: "Award " + i, type: 0 });
  for (let i = 20; i < 40; i++) add(i, { source: "Himalayas" });
  const data = { profile: { Interests: "design" }, goals: [1] };
  const { list, access } = (await catalog("a@b.co", data, false));
  const count = (f) => list.filter(f).length;
  assert.deepEqual([count((l) => !l.source), count((l) => l.source), access.hidden], [10, 10, 2]);
});

test("live internships remain discoverable within the match cap", async () => {
  sql("DELETE FROM listings").run();
  for (let i = 0; i < 14; i++) {
    const info = { title: i < 12 ? "Developer" : "Research Intern", type: 1, org: "Team", live: true, url: "https://example.org/" + i };
    sql("INSERT INTO listings(info,seen) VALUES(?,?)").run(JSON.stringify(info),Date.now());
  }
  for (const email of ["demo-123","student@example.com"]) {
    const {list} = (await catalog(email,{goals:[1]},false));
    assert.equal(list.length,10);
    assert.equal(list.filter(r=>r.type===4 && r.locked && !r.url).length,2);
  }
});

test("scholarships stay discoverable when a full set of jobs scores higher", async () => {
  sql("DELETE FROM listings").run();
  for (let i = 0; i < 14; i++) {
    const type = i < 12 ? 1 : 0;
    const info = { title: type ? "Developer" : "Scholarship", type, org: "Team", live: true, url: "https://example.org/" + i };
    sql("INSERT INTO listings(info,seen) VALUES(?,?)").run(JSON.stringify(info), Date.now());
  }
  for (const email of ["demo-123", "student@example.org"]) {
    const { list } = await catalog(email, { goals: [1] }, false);
    assert.equal(list.length, 10);
    assert.equal(list.filter(r => r.type === 0 && r.locked && !r.url).length, 2);
  }
});
