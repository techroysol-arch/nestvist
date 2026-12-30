import { sql } from "./db.mjs";
import { balance, addCredits, transaction } from "./credits.mjs";
import { FREE_MATCHES, EXTRA_MATCHES, FREE_APPLICATIONS } from "./plans.mjs";
import { listFor } from "./match.mjs";

export async function catalog(email, data, admin, action = "", body = {}) {
  const rows = await listFor(email, data);
  if (admin) return { list: rows };
  const demo = !email.includes("@");
  const live = rows
    .filter((r) => r.live)
    .sort((a, b) => b.match.score - a.match.score);
  const samples = rows.filter((r) => !r.live);
  // Imported jobs are free to open, so they are ranked apart from the rest.
  // They never fill a user's match slots or count as something to pay for.
  const own = live.filter((r) => !r.source);
  // Give each category its own allowance. Extra slots apply once across
  // categories, in score order. Expired listings come last.
  function ranks(group) {
    const now = Date.now();
    const closed = r => Boolean(r.closed || (r.expires && r.expires <= now)
      || (r.date && r.date + 86400000 < now));
    const counts = new Map();
    let overflow = FREE_MATCHES;
    return group.sort((a,b) => Number(closed(a)) - Number(closed(b))).map(r => {
      const index = counts.get(r.type) || 0;
      counts.set(r.type, index + 1);
      return [r.id, index < FREE_MATCHES ? index : overflow++];
    });
  }
  const rank = new Map([...ranks(own), ...ranks(live.filter(r => r.source))]);
  if (demo)
    return {
      list: [
        ...samples,
        ...live
          .filter((r) => rank.get(r.id) < FREE_MATCHES)
          .map((r) => (r.source ? r : { ...r, url: undefined, locked: true })),
      ],
    };
  return await transaction(async () => {
    // Preserve existing tracked applications on first use.
    const legacy = live
      .filter((r) => Object.hasOwn(data.apps || {}, r.id))
      .map((r) => r.id);
    await sql("INSERT OR IGNORE INTO access(email,unlocked) VALUES(?,?)").run(
      email,
      JSON.stringify(legacy),
    );
    const state = await sql("SELECT * FROM access WHERE email=?").get(email);
    const ids = new Set(JSON.parse(state.unlocked));
    let limit = FREE_MATCHES + state.extra;
    const remaining = () => Math.max(0, FREE_APPLICATIONS - ids.size);
    async function spend(ref) {
      if (
        body.cost !== 1 ||
        (await balance(email)) < 1 ||
        !(await addCredits(email, -1, ref))
      )
        throw Error("Credit unavailable");
    }
    // Unlocked links remain available even when rankings change.
    const saved = new Set(data.saved || []);
    const shown = (r) =>
      rank.get(r.id) < limit || ids.has(r.id) || saved.has(r.id);
    if (action === "expand") {
      if (body.limit !== limit || own.every(shown))
        return { error: "Matches changed. Refresh before unlocking more." };
      await spend("expand:" + limit + ":" + email);
      await sql("UPDATE access SET extra=extra+? WHERE email=?").run(
        EXTRA_MATCHES,
        email,
      );
      limit += EXTRA_MATCHES;
    }
    const visible = live.filter(shown);
    const row = visible.find((r) => r.id === body.id);
    if (action === "unlock" && !ids.has(body.id) && !row?.source) {
      if (
        !row?.url?.startsWith("https://") ||
        (row.date && row.date + 86400000 < Date.now())
      )
        return { error: "Application unavailable." };
      if (!remaining()) {
        if (body.cost !== 1)
          return { error: "No free applications left. Refresh to continue." };
        await spend("application:" + row.id + ":" + email);
      }
      ids.add(row.id);
      await sql("UPDATE access SET unlocked=? WHERE email=?").run(
        JSON.stringify([...ids]),
        email,
      );
    }
    return {
      list: [
        ...samples,
        ...visible.map((r) =>
          // Himalayas requires a visible link, so its jobs are never locked.
          ids.has(r.id) || r.source
            ? r
            : { ...r, url: undefined, locked: true, hasLink: !!r.url },
        ),
      ],
      access: {
        limit,
        extra: EXTRA_MATCHES,
        hidden: own.filter((r) => !shown(r)).length,
        remaining: remaining(),
        credits: await balance(email),
      },
    };
  });
}
