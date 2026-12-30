import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
const derive = promisify(scrypt);
export async function passwordHash(password) {
  const salt = randomBytes(16).toString("hex");
  const result = await derive(password, salt, 64);
  return salt + ":" + result.toString("hex");
}
export async function checkPassword(password, email, stored) {
  // Previous records used the email as the salt. Upgrade on successful login.
  const [salt, digest] = stored?.includes(":")
    ? stored.split(":")
    : [email, stored];
  const actual = await derive(password, salt, 64);
  const expected = Buffer.from(digest || "", "hex");
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
const buckets = new Map();
function limited(key, max) {
  const now = Date.now();
  let bucket = buckets.get(key);
  if (!bucket || bucket.end <= now) {
    if (buckets.size >= 10000) {
      for (const [id, value] of buckets)
        if (value.end <= now) buckets.delete(id);
      if (buckets.size >= 10000) return true;
    }
    bucket = { end: now + 60000, count: 0 };
    buckets.set(key, bucket);
  }
  return ++bucket.count > max;
}
const limits = {
  load: 100,
  calendar: 30,
  visit: 240,
  analytics: 60,
  signup: 6,
  forgot: 6,
  verify: 20,
  reset: 20,
  signin: 20,
  google: 20,
  assist: 10,
  expand: 10,
  unlock: 30,
  match: 30,
  publish: 30,
  logout: 30,
  save: 300,
  cvs: 60,
  cvwrite: 10,
  cvsave: 60,
  cvdelete: 30,
  buy: 10,
  suggest: 10,
  suggestions: 60,
  review: 60,
  unpublish: 60,
};
export function guard(req, res, next) {
  res.set({
    "Cache-Control": "no-store",
    "X-Robots-Tag": "noindex, nofollow",
    "X-Content-Type-Options": "nosniff",
  });
  const action = req.path.slice(1);
  if (req.method !== "POST" || !Object.hasOwn(limits, action))
    return res.status(404).json({ error: "Unknown endpoint" });
  const origin = req.get("origin");
  if (
    !req.is("application/json") ||
    req.get("sec-fetch-site") === "cross-site" ||
    (origin &&
      origin !== process.env.SITE_URL &&
      origin !== "http://" + req.get("host") &&
      origin !== "https://" + req.get("host"))
  )
    return res.status(403).json({ error: "Invalid request" });
  if (
    limited(action + ":" + (req.ip || req.socket.remoteAddress), limits[action])
  )
    return res
      .status(429)
      .set("Retry-After", "60")
      .json({ error: "Too many requests. Please wait a minute." });
  next();
}
