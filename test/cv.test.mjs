import { test, after } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { createServer } from "node:http";
import express from "express";

const SECRET = "sk_test_x";
const prompts = [];
let aiFails = false,
  hold = null;
const paid = new Map(); // reference to what Paystack reports
// Stands in for both OpenAI and Paystack.
const fake = createServer(async (req, res) => {
  let raw = "";
  for await (const c of req) raw += c;
  const send = (v) => res.end(JSON.stringify(v));
  if (req.url === "/responses") {
    prompts.push(raw);
    if (hold) await hold;
    if (aiFails) {
      res.statusCode = 500;
      return send({ error: { message: "down" } });
    }
    const json = {
      headline: "Designer", summary: "Designs things.",
      experience: [{ role: "Designer", organisation: "Acme", place: "", dates: "2024", points: ["Led X", " "] }],
      education: [], skills: ["Figma"], achievements: [], extras: [], tips: ["Add dates"],
    };
    return send({ status: "completed", output: [{ type: "message", content: [{ type: "output_text", text: JSON.stringify(json) }] }] });
  }
  if (req.url === "/transaction/initialize") {
    const b = JSON.parse(raw);
    paid.set(b.reference, { status: "abandoned", ...b });
    return send({ status: true, data: { authorization_url: "https://checkout.example/" + b.reference } });
  }
  send({ status: true, data: paid.get(req.url.split("/").pop()) });
});
await new Promise((r) => fake.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${fake.address().port}`;
Object.assign(process.env, {
  NESVIST_DB: ":memory:", OPENAI_API_KEY: "test", OPENAI_BASE_URL: base,
  PAYSTACK_SECRET_KEY: SECRET, PAYSTACK_BASE_URL: base, SITE_URL: "https://example.org",
});
const { sql } = await import("../server/db.mjs");
const { default: api } = await import("../api.mjs");
const server = await new Promise((r) => {
  const s = express().use("/api", api).listen(0, "127.0.0.1", () => r(s));
});
after(() => { server.close(); fake.close(); });
const root = `http://127.0.0.1:${server.address().port}/api/`;
let n = 0;
function account(email) {
  const token = "t" + ++n;
  sql("INSERT INTO users(email,token,expires,data) VALUES(?,?,?,'{}')").run(email, token, Date.now() + 1e8);
  return async (action, body = {}) =>
    (await fetch(root + action, {
      method: "POST",
      headers: { "Content-Type": "application/json", cookie: "nv=" + token },
      body: JSON.stringify(body),
    })).json();
}
const webhook = (body, secret = SECRET) => {
  const raw = JSON.stringify(body);
  return fetch(root + "paystack", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-paystack-signature": createHmac("sha512", secret).update(raw).digest("hex") },
    body: raw,
  });
};
const brief = {
  name: "Ada Private", email: "ada@private.example", phone: "+234 1", location: "Hidden Town", links: "ada.example",
  role: "Designer", experience: "Designer at Acme since 2024, led X",
};

test("credits pay for CVs and failures are refunded", async () => {
  const ada = account("ada@example.com");
  assert.equal((await ada("cvs")).credits, 2);
  assert.ok((await ada("cvwrite", { ...brief, role: "" })).error);
  assert.ok((await ada("cvwrite", { name: "A", role: "B" })).error);

  aiFails = true;
  assert.match((await ada("cvwrite", brief)).error, /credit was returned/);
  aiFails = false;
  assert.deepEqual([(await ada("cvs")).credits, (await ada("cvs")).cvs.length], [2, 0]);

  const first = await ada("cvwrite", brief);
  assert.equal(first.credits, 1);
  const cv = first.cvs.find((c) => c.id === first.id);
  assert.equal(cv.contact.name, "Ada Private");
  assert.deepEqual(cv.content.experience[0].points, ["Led X"]);
  for (const secret of ["Ada Private", "private.example", "+234 1", "Hidden Town", "ada.example"])
    assert.ok(!prompts.join().includes(secret), secret + " is not sent to AI");

  await ada("cvwrite", brief);
  const calls = prompts.length;
  assert.match((await ada("cvwrite", brief)).error, /no credits/);
  assert.equal(prompts.length, calls, "no AI call without a credit");

  // Editing is free, and other users cannot reach the CV.
  const edited = await ada("cvsave", { id: cv.id, contact: cv.contact, content: { ...cv.content, headline: "Lead Designer" } });
  assert.equal(edited.cvs.find((c) => c.id === cv.id).content.headline, "Lead Designer");
  assert.equal(edited.credits, 0);
  const eve = account("eve@example.com");
  assert.ok((await eve("cvsave", { id: cv.id, contact: { name: "Eve" }, content: {} })).error);
  assert.equal((await eve("cvdelete", { id: cv.id })).cvs.length, 0);
  assert.equal((await ada("cvs")).cvs.length, 2);
  // Deleting never frees an id that the ledger already used.
  assert.equal((await ada("cvdelete", { id: edited.cvs[0].id })).credits, 0);
});

test("parallel requests cannot spend one credit twice", async () => {
  const bob = account("bob@example.com");
  let release;
  hold = new Promise((r) => (release = r));
  const both = [bob("cvwrite", brief), bob("cvwrite", brief)];
  const loser = await Promise.race(both);
  assert.match(loser.error, /still being written/);
  release();
  hold = null;
  await Promise.all(both);
  assert.equal((await bob("cvs")).credits, 1);
  // A CV interrupted by a restart is refunded.
  sql("INSERT INTO cvs(email,brief,contact,created) VALUES('bob@example.com','{}','{}',1)").run();
  assert.equal((await bob("cvs")).credits, 2);
  assert.equal((await bob("cvs")).credits, 2);
});

test("payments add credits once, and only when they match", async () => {
  const kim = account("kim@example.com");
  await kim("cvs");
  assert.ok((await kim("buy", { pack: "nope" })).error);
  const buy = async () => (await kim("buy", { pack: "starter" })).url.split("/").pop();
  const ref = await buy();
  assert.deepEqual(
    [paid.get(ref).amount, paid.get(ref).currency, paid.get(ref).callback_url],
    [300, "USD", "https://example.org/api/paid"],
  );
  const success = { event: "charge.success", data: { reference: ref } };
  const credits = async () => (await kim("cvs")).credits;

  // Announced but not confirmed by Paystack.
  assert.equal((await webhook(success)).status, 200);
  assert.equal(await credits(), 2);
  paid.get(ref).status = "success";
  assert.equal((await webhook(success, "wrong")).status, 401);
  assert.equal(sql("SELECT status FROM payments WHERE ref=?").get(ref).status, "pending");
  await Promise.all([webhook(success), webhook(success)]);
  const back = await fetch(root + "paid?reference=" + ref, { redirect: "manual" });
  assert.equal(back.headers.get("location"), "/?payment=done#CV%20Writer");
  assert.equal(await credits(), 7);

  // Wrong amounts and currencies are refused.
  for (const wrong of [{ amount: 1 }, { currency: "NGN" }]) {
    const bad = await buy();
    Object.assign(paid.get(bad), { status: "success" }, wrong);
    await webhook({ event: "charge.success", data: { reference: bad } });
    assert.equal(await credits(), 7);
  }
  // A missed redirect and webhook is picked up on the next visit.
  paid.get(await buy()).status = "success";
  assert.equal(await credits(), 12);
  const unknown = await fetch(root + "paid?reference=nope", { redirect: "manual" });
  assert.match(unknown.headers.get("location"), /pending/);
});

test("demo visitors cannot write or buy", async () => {
  const demo = account("demo-1");
  for (const a of ["cvs", "cvwrite", "buy"]) assert.ok((await demo(a, brief)).error);
});
