// Supabase Cron invokes a single bounded unit of work per request.
export default async function refresh(req, res) {
  const secret = process.env.CRON_SECRET;
  res.setHeader("Cache-Control", "no-store");
  if (
    process.env.NESVIST_MODE !== "app" ||
    !secret ||
    req.method !== "POST" ||
    req.headers.authorization !== "Bearer " + secret
  )
    return res.status(404).end();
  const { sql, transaction } = await import("../server/db.mjs");
  const { KINDS, activeUsers, demand, regions, searchRegion } =
    await import("../server/discover.mjs");
  const { visit } = await import("../server/links.mjs");
  const { importJobs, jobsDue } = await import("../server/jobs.mjs");
  await sql(
    "DELETE FROM users WHERE email LIKE 'demo-%' AND email NOT LIKE '%@%' AND expires<?",
  ).run(Date.now());
  const wanted = demand(await activeUsers());
  if (await jobsDue()) return res.json(await importJobs(wanted));
  if (!process.env.OPENAI_API_KEY) return res.json({ skipped: true });
  const week = Math.floor(Date.now() / 604800000);
  const areas = regions(week);
  const task = await transaction(async () => {
    const key = "discovery-" + week;
    const next =
      (await sql("SELECT value FROM state WHERE name=?").get(key))?.value || 0;
    if (next >= KINDS.length * areas.length) return null;
    await sql(
      "INSERT INTO state(name,value) VALUES(?,?) ON CONFLICT(name) DO UPDATE SET value=excluded.value",
    ).run(key, next + 1);
    return {
      kind: KINDS[Math.floor(next / areas.length)],
      region: areas[next % areas.length],
    };
  });
  if (!task) return res.json({ skipped: true });
  return res.json(await searchRegion(task.kind, task.region, wanted, visit));
}
