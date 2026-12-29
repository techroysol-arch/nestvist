import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { sql, transaction } from "./db.mjs";
import { CURRENCY, FREE_CREDITS, PACKS } from "./plans.mjs";

const DAY = 86400000;
export const paymentsEnabled = () => !!process.env.PAYSTACK_SECRET_KEY;

export { transaction };

// Every change is one ledger row. A unique ref means it can only happen once.
export const addCredits = async (email, amount, ref) =>
  (
    await sql(
      "INSERT OR IGNORE INTO credits(email,amount,ref,at) VALUES(?,?,?,?)",
    ).run(email, amount, ref, Date.now())
  ).changes === 1;

export async function balance(email) {
  await addCredits(email, FREE_CREDITS, "welcome:" + email);
  return (
    await sql("SELECT SUM(amount) n FROM credits WHERE email=?").get(email)
  ).n;
}

async function paystack(path, body) {
  const response = await fetch(
    (process.env.PAYSTACK_BASE_URL || "https://api.paystack.co") + path,
    {
      method: body ? "POST" : "GET",
      signal: AbortSignal.timeout(20000),
      headers: {
        Authorization: "Bearer " + process.env.PAYSTACK_SECRET_KEY,
        "Content-Type": "application/json",
      },
      body: body && JSON.stringify(body),
    },
  );
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.status)
    throw Error(`Paystack ${response.status}: ${result.message || "failed"}`);
  return result.data;
}

// Starts a checkout and returns the Paystack page to send the user to.
export async function startPayment(email, packId, site) {
  const pack = PACKS.find((p) => p.id === packId);
  if (!pack) throw Error("Unknown credit pack");
  const ref = "nv-" + randomBytes(16).toString("hex");
  await sql(
    "INSERT INTO payments(ref,email,credits,price,currency,status,at) VALUES(?,?,?,?,?,'pending',?)",
  ).run(ref, email, pack.credits, pack.price, CURRENCY, Date.now());
  const { authorization_url: url } = await paystack("/transaction/initialize", {
    email,
    amount: pack.price,
    currency: CURRENCY,
    reference: ref,
    callback_url: site + "/api/paid",
  });
  if (!url?.startsWith("https://"))
    throw Error("Paystack sent no checkout link");
  return url;
}

// Asks Paystack whether a payment succeeded and adds its credits once.
export async function settle(ref) {
  const payment = await sql("SELECT * FROM payments WHERE ref=?").get(
    String(ref),
  );
  if (!payment) return false;
  if (payment.status === "paid") return true;
  const data = await paystack(
    "/transaction/verify/" + encodeURIComponent(payment.ref),
  );
  if (data.status !== "success") return false;
  if (
    data.reference !== payment.ref ||
    data.amount !== payment.price ||
    data.currency !== payment.currency
  ) {
    console.error("Payment does not match its order:", payment.ref);
    return false;
  }
  await transaction(async () => {
    await addCredits(payment.email, payment.credits, "pay:" + payment.ref);
    await sql("UPDATE payments SET status='paid' WHERE ref=?").run(payment.ref);
  });
  return true;
}

// Catches payments whose redirect and webhook were both missed.
export async function settlePending(email) {
  if (!paymentsEnabled()) return;
  const rows = await sql(
    "SELECT ref FROM payments WHERE email=? AND status='pending' AND at>? ORDER BY at DESC LIMIT 3",
  ).all(email, Date.now() - 3 * DAY);
  await Promise.allSettled(rows.map((r) => settle(r.ref)));
}

export function signedByPaystack(raw, signature) {
  if (!paymentsEnabled() || !raw || typeof signature !== "string") return false;
  const expected = createHmac("sha512", process.env.PAYSTACK_SECRET_KEY)
    .update(raw)
    .digest();
  const given = Buffer.from(signature, "hex");
  return given.length === expected.length && timingSafeEqual(given, expected);
}
