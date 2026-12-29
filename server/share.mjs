import { sql } from "./db.mjs";
import { canonical, visit } from "./links.mjs";
import { deadline, KINDS } from "./discover.mjs";
import { clean, findListing, slug } from "./text.mjs";
import { isOpen } from "./match.mjs";

const DAY = 86400000;
const MAX_PENDING = 10;
const parse = (row) => ({
  ...JSON.parse(row.info),
  id: row.id,
  seen: row.seen,
});

// Checks a form from an admin or a community member.
function readListing(b) {
  const kind = KINDS.find((k) => k.kind === b.kind);
  if (!kind) return { error: "Choose a type" };
  const link = clean(b.url, 2000).replace(/^http:\/\//i, "https://");
  const url = canonical(/^https:\/\//i.test(link) ? link : "https://" + link);
  if (!url) return { error: "Enter the full web address of the opportunity" };
  const info = {
    title: clean(b.title, 140),
    org: clean(b.org, 100),
    kind: kind.kind,
    type: kind.type,
    place: clean(b.place, 60),
    fund: clean(b.fund, 40) || "See provider",
    skill: clean(b.skill, 40) || "General",
    eligibility: clean(b.eligibility, 300),
    summary: clean(b.summary, 400),
    date: deadline(b.date),
    url,
  };
  if (!info.title || !info.org || !info.place)
    return { error: "Add a title, organisation and location" };
  if (info.date === undefined) return { error: "Check the deadline" };
  if (info.date && info.date < Date.now() - DAY)
    return { error: "That deadline has passed" };
  return { info };
}

const visible = (row) => {
  if (!row) return false;
  const l = parse(row);
  return l.live && !l.removed && isOpen(l, l.seen);
};
const taken = { error: "This opportunity is already on NESVIST" };

// Publishes a new listing, or replaces the one with the given id.
async function publish(b, by, id) {
  const { info, error } = readListing(b);
  if (error) return { error };
  const key = slug(info.org, info.title);
  const same = await findListing(info.url, key);
  if (same && same.id !== id && visible(same)) return taken;
  const row = id
    ? await sql("SELECT id,info,seen FROM listings WHERE id=?").get(id)
    : same;
  if (id && !(row && JSON.parse(row.info).live))
    return { error: "Listing not found" };
  if (id && JSON.parse(row.info).source)
    return { error: "Jobs from Himalayas can be removed but not edited" };
  // Frees the link when a hidden or closed listing still holds it.
  await sql(
    "UPDATE listings SET url=NULL WHERE url=? AND id IS DISTINCT FROM ?",
  ).run(info.url, row?.id ?? null);
  const json = JSON.stringify({ tags: [], ...info, live: true, by });
  // No seen date: people's listings stay up until they close or are removed.
  if (row)
    await sql(
      "UPDATE listings SET info=?,url=?,slug=?,seen=NULL WHERE id=?",
    ).run(json, info.url, key, row.id);
  else
    await sql("INSERT INTO listings(info,url,slug) VALUES(?,?,?)").run(
      json,
      info.url,
      key,
    );
  return {};
}
export const publishListing = async (b) =>
  await publish(b, "team", Number.isInteger(b.id) ? b.id : undefined);

// Hidden, not deleted, so the web search does not bring it back.
export async function removeListing(id) {
  const row = await sql("SELECT id,info FROM listings WHERE id=?").get(
    Number(id),
  );
  const info = row && JSON.parse(row.info);
  if (!info?.live) return { error: "Listing not found" };
  await sql("UPDATE listings SET info=? WHERE id=?").run(
    JSON.stringify({ ...info, removed: true }),
    row.id,
  );
  return {};
}

export async function suggest(email, b, read = visit) {
  const { info, error } = readListing(b);
  if (error) return { error };
  if (visible(await findListing(info.url, slug(info.org, info.title))))
    return taken;
  const { status } = await read(info.url);
  if (status === 404 || status === 410)
    return { error: "That link leads to a missing page. Please check it." };
  const pending = await sql(
    "SELECT email,url FROM suggestions WHERE status='pending'",
  ).all();
  if (pending.some((p) => p.url === info.url))
    return { error: "Someone has already shared this. It is being reviewed." };
  if (pending.filter((p) => p.email === email).length >= MAX_PENDING)
    return { error: "You have 10 waiting for review. Please try again later." };
  await sql(
    "INSERT INTO suggestions(email,info,url,loads,status,at) VALUES(?,?,?,?,'pending',?)",
  ).run(
    email,
    JSON.stringify(info),
    info.url,
    Number(status >= 200 && status < 300),
    Date.now(),
  );
  return {};
}

export async function listSuggestions(email, admin) {
  const view = (r) => ({
    id: r.id,
    status: r.status,
    note: r.note,
    at: r.at,
    listing: JSON.parse(r.info),
  });
  return {
    mine: (
      await sql(
        "SELECT * FROM suggestions WHERE email=? ORDER BY id DESC LIMIT 50",
      ).all(email)
    ).map(view),
    ...(admin && {
      queue: (
        await sql(
          "SELECT * FROM suggestions WHERE status='pending' ORDER BY id LIMIT 100",
        ).all()
      ).map((r) => ({ ...view(r), email: r.email, loads: !!r.loads })),
    }),
  };
}

export async function review({ id, approve, listing, note }) {
  const row = await sql(
    "SELECT * FROM suggestions WHERE id=? AND status='pending'",
  ).get(Number(id));
  if (!row) return { error: "This was already reviewed" };
  if (approve === true) {
    const result = await publish(listing || {}, "community");
    if (result.error) return result;
  }
  await sql("UPDATE suggestions SET status=?,note=? WHERE id=?").run(
    approve === true ? "approved" : "declined",
    clean(note, 300),
    row.id,
  );
  return {};
}
