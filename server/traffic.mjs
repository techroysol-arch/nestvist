import { sql, postgres } from "./db.mjs";

if (!postgres)
  await sql(`CREATE TABLE IF NOT EXISTS traffic (
 day TEXT NOT NULL, page TEXT NOT NULL, views INTEGER NOT NULL, visits INTEGER NOT NULL,
 PRIMARY KEY(day,page)
)`).run();
const pages = new Set([
  "Homepage",
  "Discovery",
  "Dashboard",
  "Applications",
  "Assistant",
  "Account",
]);
const increment = sql(
  "INSERT INTO traffic VALUES(?,?,?,?) ON CONFLICT(day,page) DO UPDATE SET views=traffic.views+1, visits=traffic.visits+excluded.visits",
);
const day = (ago = 0) =>
  new Date(Date.now() - ago * 86400000).toISOString().slice(0, 10);
export async function record(req) {
  const { page, start } = req.body;
  if (!pages.has(page) || typeof start !== "boolean") return false;
  if (
    req.headers.dnt === "1" ||
    req.headers["sec-gpc"] === "1" ||
    /bot|crawler|spider|preview/i.test(req.headers["user-agent"] || "")
  )
    return true;
  await increment.run(day(), page, 1, Number(start));
  return true;
}
export async function report(days) {
  const period = [7, 30, 90].includes(days) ? days : 30;
  const since = day(period - 1);
  const totals = await sql(
    "SELECT day,sum(visits) visits,sum(views) views FROM traffic WHERE day>=? GROUP BY day",
  ).all(since);
  const daily = Array.from({ length: period }, (_, i) => {
    const date = day(period - i - 1);
    return (
      totals.find((t) => t.day === date) || { day: date, visits: 0, views: 0 }
    );
  });
  const areas = await sql(
    "SELECT page,sum(views) views,sum(visits) visits FROM traffic WHERE day>=? GROUP BY page ORDER BY views DESC",
  ).all(since);
  return { daily, areas };
}
