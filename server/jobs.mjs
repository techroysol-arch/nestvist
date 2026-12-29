import { sql } from "./db.mjs";
import { clean, findListing, slug } from "./text.mjs";
import { canonical } from "./links.mjs";
import { isOpen } from "./match.mjs";

// Remote jobs from the Himalayas API. Their terms (clause 113) require the
// apply link unchanged, a visible link back, and removal once a job closes.
const DAY = 86400000;
const SOURCE = "Himalayas";
const PER_SEARCH = 6;
const PER_COMPANY = 2;
const PER_RUN = 40;
const BROAD = [
  "design",
  "marketing",
  "software",
  "customer support",
  "data",
  "project manager",
  "writing",
  "finance",
  "sales",
  "education",
];
const base = () =>
  process.env.HIMALAYAS_BASE_URL || "https://himalayas.app/jobs/api";
const enabled = () => process.env.HIMALAYAS !== "off";
const list = (v) =>
  Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];

async function get(path) {
  const key = process.env.HIMALAYAS_API_KEY;
  const response = await fetch(base() + path, {
    signal: AbortSignal.timeout(20000),
    headers: key ? { Authorization: "Bearer " + key } : {},
  });
  return {
    status: response.status,
    body: await response.json().catch(() => ({})),
  };
}

// Searches follow users' interests and countries, or broad fields without any.
export function searches({ interests, countries }) {
  const day = Math.floor(Date.now() / DAY);
  const terms = interests.length
    ? interests.slice(0, 6)
    : [0, 1, 2, 3, 4].map((i) => BROAD[(day * 5 + i) % BROAD.length]);
  return [
    ...Array.from(new Set(["internship", ...terms]), (q) => ({
      q,
      worldwide: "true",
    })),
    ...countries
      .slice(0, 4)
      .flatMap((country) => [
        { country, sort: "recent" },
        ...terms.slice(0, 2).map((q) => ({ q, country })),
      ]),
  ].map((s) => "/search?" + new URLSearchParams({ ...s, ai_training: "hide" }));
}

function toListing(job) {
  const guid = canonical(job.guid);
  const apply = canonical(job.applicationLink);
  const ours = (u) => u && new URL(u).hostname === "himalayas.app";
  const title = clean(job.title, 140),
    org = clean(job.companyName, 100);
  const expires = job.expiryDate * 1000;
  if (
    !ours(guid) ||
    !ours(apply) ||
    !title ||
    !org ||
    !(expires > Date.now()) ||
    !(job.pubDate * 1000 > Date.now() - 30 * DAY)
  )
    return null;
  const countries = list(job.locationRestrictions).map((c) => clean(c, 60));
  const zones = Array.isArray(job.timezoneRestrictions)
    ? job.timezoneRestrictions.length
    : 0;
  const few = countries.slice(0, 2).join(", ");
  const period = clean(job.salaryPeriod, 20) || "annual";
  const pay =
    job.minSalary > 0 && job.currency
      ? ` Pay: ${clean(job.currency, 5)} ${[job.minSalary, job.maxSalary]
          .filter((n) => n > 0)
          .map((n) => Number(n).toLocaleString("en-US"))
          .join(" to ")} (${period}).`
      : "";
  return {
    guid,
    info: {
      title,
      org,
      kind: "Job",
      type: 1,
      place: clean(
        !countries.length
          ? "Remote, worldwide"
          : countries.length < 3
            ? "Remote, " + few
            : `Remote, ${countries.length} countries`,
        60,
      ),
      fund: clean(job.employmentType, 40) || "See provider",
      skill: clean(list(job.parentCategories)[0], 40) || "General",
      tags: list(job.categories)
        .slice(0, 8)
        .map((t) => clean(t.replaceAll("-", " "), 40)),
      countries,
      eligibility: clean(
        [
          countries.length
            ? "Open to people in " +
              countries.slice(0, 8).join(", ") +
              (countries.length > 8
                ? ` and ${countries.length - 8} more countries`
                : "")
            : "Open worldwide",
          zones > 0 && zones < 24 && "Time zone limits apply",
          list(job.seniority).join(" or "),
        ]
          .filter(Boolean)
          .join(". "),
        300,
      ),
      summary: clean(clean(job.excerpt, 320) + pay, 400),
      date: null, // the feed gives a listing end date, not an apply-by date
      expires,
      url: job.applicationLink,
      live: true,
      found: true,
      source: SOURCE,
      sourceUrl: guid,
    },
  };
}

async function save({ guid, info }) {
  const key = slug(info.org, info.title);
  const old = await findListing(guid, key);
  if (!old) {
    await sql("INSERT INTO listings(info,url,slug,seen) VALUES(?,?,?,?)").run(
      JSON.stringify(info),
      guid,
      key,
      Date.now(),
    );
    return "added";
  }
  const kept = JSON.parse(old.info);
  // The employer's own page, or a person's entry, beats a job board copy.
  if (kept.removed || (kept.source !== SOURCE && isOpen(kept, old.seen)))
    return "skipped";
  await sql("UPDATE listings SET info=?,url=?,slug=?,seen=? WHERE id=?").run(
    JSON.stringify(info),
    guid,
    key,
    Date.now(),
    old.id,
  );
  return "updated";
}

const open = async () =>
  (
    await sql(
      "SELECT id,info,seen FROM listings WHERE url LIKE 'https://himalayas.app/%'",
    ).all()
  )
    .map((r) => ({ ...r, info: JSON.parse(r.info) }))
    .filter(
      (r) =>
        r.info.source === SOURCE && !r.info.removed && isOpen(r.info, r.seen),
    );

export const jobsDue = async (now = Date.now()) =>
  enabled() &&
  now -
    ((await sql("SELECT value FROM state WHERE name='jobs'").get())?.value ||
      0) >=
    DAY;

export async function importJobs(wanted, { pause = 1100 } = {}) {
  if (!enabled()) return { off: true };
  const count = { added: 0, updated: 0, skipped: 0, closed: 0, errors: 0 };
  const wait = () => new Promise((r) => setTimeout(r, pause));
  const started = Date.now();
  await sql(
    "INSERT INTO state VALUES('jobs',?) ON CONFLICT(name) DO UPDATE SET value=excluded.value",
  ).run(started);
  const companies = new Map();
  const seen = new Set();
  let limited = false;
  for (const path of searches(wanted)) {
    if (count.added >= PER_RUN) break;
    const { status, body } = await get(path).catch(() => ({ status: 0 }));
    if (status === 429) {
      limited = true;
      break;
    }
    if (status !== 200) count.errors++;
    let taken = 0;
    for (const job of Array.isArray(body?.jobs) ? body.jobs : []) {
      const listing = toListing(job);
      if (
        !listing ||
        seen.has(listing.guid) ||
        taken >= PER_SEARCH ||
        count.added >= PER_RUN
      )
        continue;
      const n = companies.get(listing.info.org) || 0;
      if (n >= PER_COMPANY) continue;
      seen.add(listing.guid);
      companies.set(listing.info.org, n + 1);
      taken++;
      count[await save(listing)]++;
    }
    await wait();
  }
  // Jobs can close early, so ask about each one today's searches did not show.
  for (const row of (await open()).filter((r) => r.seen < started)) {
    if (limited) break;
    const path = new URL(row.info.sourceUrl).pathname;
    const { status, body } = await get(path).catch(() => ({ status: 0 }));
    if (status === 429) limited = true;
    else if (status === 404 || status === 410) {
      row.info.expires = Date.now() - 1;
      await sql("UPDATE listings SET info=? WHERE id=?").run(
        JSON.stringify(row.info),
        row.id,
      );
      count.closed++;
    } else if (status === 200 && body.job?.expiryDate) {
      row.info.expires = body.job.expiryDate * 1000;
      await sql("UPDATE listings SET info=?,seen=? WHERE id=?").run(
        JSON.stringify(row.info),
        Date.now(),
        row.id,
      );
    }
    await wait();
  }
  if (limited) count.limited = true;
  return count;
}
