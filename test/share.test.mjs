import { test, after } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import express from "express";

let found = [];
const openai = createServer(async (req, res) => {
  let raw = "";
  for await (const c of req) raw += c;
  if (raw.includes("simulate-failure")) return res.end("{}");
  const { tools, instructions } = JSON.parse(raw);
  const json = tools
    ? { opportunities: /for scholarships/.test(instructions) ? found : [] }
    : { matches: [] };
  res.end(
    JSON.stringify({
      status: "completed",
      output: [
        {
          type: "message",
          content: [{ type: "output_text", text: JSON.stringify(json) }],
        },
      ],
    }),
  );
});
await new Promise((r) => openai.listen(0, "127.0.0.1", r));
Object.assign(process.env, {
  NESVIST_DB: ":memory:",
  ADMIN_EMAIL: "boss@example.com",
  OPENAI_API_KEY: "test",
  HIMALAYAS: "off",
  OPENAI_BASE_URL: `http://127.0.0.1:${openai.address().port}`,
});
const { sql } = await import("../server/db.mjs");
const { default: api } = await import("../api.mjs");
const { suggest } = await import("../server/share.mjs");
const { runDiscovery } = await import("../server/discover.mjs");
const server = await new Promise((r) => {
  const s = express()
    .use("/api", api)
    .listen(0, "127.0.0.1", () => r(s));
});
after(() => {
  server.close();
  openai.close();
});
function account(email) {
  sql("INSERT INTO users(email,token,expires,data) VALUES(?,?,?,'{}')").run(
    email,
    email.split("@")[0].replace("-", ""),
    Date.now() + 1e8,
  );
  return async (action, body = {}) =>
    (
      await fetch(`http://127.0.0.1:${server.address().port}/api/${action}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          cookie: "nv=" + email.split("@")[0].replace("-", ""),
        },
        body: JSON.stringify(body),
      })
    ).json();
}
const date = (n) =>
  new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
// .invalid never resolves, so link checks stay off the network.
const entry = (name, extra = {}) => ({
  title: name + " Fund",
  org: "Village Trust",
  kind: "Grant",
  url: `https://${name.toLowerCase()}.invalid/apply`,
  place: "Ghana",
  date: date(20),
  ...extra,
});
const boss = account("boss@example.com"),
  ann = account("ann@example.com"),
  bob = account("bob@example.com"),
  demo = account("demo-9");
const titles = async (user) =>
  (await user("load")).list
    .filter((l) => l.live)
    .map((l) => l.title)
    .sort();

test("admin adds, edits and removes listings", async () => {
  for (const a of ["publish", "unpublish", "review"])
    assert.match((await ann(a, entry("Hack"))).error, /Admin/);
  for (const bad of [
    { kind: "Lottery" },
    { url: "javascript:alert(1)" },
    { url: "https://127.0.0.1/" },
    { title: " " },
    { date: date(-3) },
    { date: "soon" },
  ])
    assert.ok(
      (await boss("publish", entry("Bad", bad))).error,
      JSON.stringify(bad),
    );
  assert.equal(
    (
      await boss(
        "publish",
        entry("Alpha", { date: "", url: "alpha.invalid/apply" }),
      )
    ).error,
    undefined,
  );
  assert.match((await boss("publish", entry("Alpha"))).error, /already/);
  const alpha = (await ann("load")).list.find((l) => l.title === "Alpha Fund");
  assert.equal(alpha.url, undefined);
  const opened = await ann("unlock", { id: alpha.id });
  assert.deepEqual(
    [
      alpha.by,
      alpha.type,
      alpha.date,
      opened.list.find((r) => r.id === alpha.id).url,
    ],
    ["team", 2, null, "https://alpha.invalid/apply"],
  );
  assert.ok(alpha.match.score > 0);
  await boss("publish", {
    ...entry("Alpha", { place: "Kenya" }),
    id: alpha.id,
  });
  assert.equal(
    (await ann("load")).list.find((l) => l.id === alpha.id).place,
    "Kenya",
  );
  assert.ok(
    (await boss("publish", { ...entry("Zed"), id: 1 })).error,
    "samples cannot be edited",
  );

  // Discovery neither overwrites it nor restores it after removal.
  const ai = {
    title: "Alpha Fund",
    organisation: "Village Trust",
    url: "https://alpha.invalid/apply",
    place: "Mars",
    funding: "",
    field: "",
    tags: [],
    eligibility: "",
    summary: "",
    deadline: null,
  };
  const run = async () => {
    found = [ai];
    await runDiscovery({
      log() {},
      read: async () => ({ status: 200, body: "alpha fund" }),
    });
  };
  await run();
  assert.equal(
    (await ann("load")).list.find((l) => l.id === alpha.id).place,
    "Kenya",
  );
  await boss("unpublish", { id: alpha.id });
  await run();
  assert.deepEqual(await titles(ann), []);
  // The admin can bring it back.
  assert.equal((await boss("publish", entry("Alpha"))).error, undefined);
  assert.deepEqual(await titles(ann), ["Alpha Fund"]);
});

test("community suggestions wait for review", async () => {
  assert.match((await demo("suggest", entry("Demo"))).error, /account/);
  assert.match((await ann("suggest", entry("Alpha"))).error, /already on/);
  assert.match(
    (
      await suggest("ann@example.com", entry("Gone"), async () => ({
        status: 404,
      }))
    ).error,
    /missing page/,
  );
  const sent = await ann("suggest", entry("Beta"));
  assert.equal(sent.mine[0].status, "pending");
  assert.equal(sent.queue, undefined, "only the admin sees the queue");
  assert.match((await bob("suggest", entry("Beta"))).error, /being reviewed/);
  await bob("suggest", entry("Spam"));
  assert.deepEqual(await titles(bob), ["Alpha Fund"], "hidden until approved");

  const { queue } = await boss("suggestions");
  assert.deepEqual(
    queue.map((q) => [q.listing.title, q.email, q.loads]),
    [
      ["Beta Fund", "ann@example.com", false],
      ["Spam Fund", "bob@example.com", false],
    ],
  );
  assert.match(
    (
      await boss("review", {
        id: queue[0].id,
        approve: true,
        listing: entry("Beta", { date: date(-5) }),
      })
    ).error,
    /passed/,
  );
  assert.equal(
    (await boss("suggestions")).queue.length,
    2,
    "a failed approval stays in the queue",
  );
  await boss("review", {
    id: queue[0].id,
    approve: true,
    listing: entry("Beta", { fund: "$500" }),
  });
  await boss("review", {
    id: queue[1].id,
    approve: false,
    note: "Asks for a fee",
  });
  assert.match(
    (await boss("review", { id: queue[0].id, approve: false })).error,
    /already reviewed/,
  );

  const { list } = await bob("load");
  const beta = list.find((l) => l.title === "Beta Fund");
  assert.deepEqual([beta.by, beta.fund], ["community", "$500"]);
  assert.ok(
    !JSON.stringify(list).includes("ann@example.com"),
    "submitter stays private",
  );
  assert.deepEqual(await titles(bob), ["Alpha Fund", "Beta Fund"]);
  const [mine] = (await bob("suggestions")).mine;
  assert.deepEqual([mine.status, mine.note], ["declined", "Asks for a fee"]);
});

test("each person can have ten suggestions waiting", async () => {
  const read = async () => ({ status: 200 });
  for (let i = 0; i < 10; i++)
    assert.deepEqual(
      await suggest("kay@example.com", entry("Kay" + "abcdefghij"[i]), read),
      {},
    );
  assert.match(
    (await suggest("kay@example.com", entry("Kayz"), read)).error,
    /10 waiting/,
  );
});

test("live access and guidance share credits and require explicit spending", async () => {
  const member = account("limits@example.com");
  const { publishListing } = await import("../server/share.mjs");
  for (let i = 0; i < 22; i++)
    assert.equal((await publishListing(entry("Offer" + i))).error, undefined);
  const { list, access } = await member("load");
  assert.equal(list.length, 20);
  assert.ok(list.every((r) => r.locked && !r.url));
  assert.ok((await member("save", { apps: { [list[0].id]: 0 } })).error);
  for (const r of list.slice(0, 3))
    await member("unlock", { id: r.id, cost: 0 });
  const id = list[3].id;
  assert.ok((await member("unlock", { id, cost: 0 })).error);
  for (let i = 0; i < 2; i++)
    assert.equal((await member("unlock", { id, cost: 1 })).access.credits, 1);
  assert.equal(
    (await member("expand", { limit: access.limit, cost: 1 })).access.credits,
    0,
  );
  assert.ok((await member("load")).list.length > 20);
  assert.ok((await member("assist", { cost: 1, prompt: "Help" })).error);
  const other = account("help@example.com");
  assert.ok((await other("assist", { prompt: "Help" })).error);
  assert.match(
    (await other("assist", { cost: 1, prompt: "simulate-failure" })).error,
    /returned/,
  );
  assert.equal((await other("assist", { cost: 1, prompt: "Help" })).credits, 1);
});
