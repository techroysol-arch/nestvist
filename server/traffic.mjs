import { sql } from "./db.mjs";

sql(`CREATE TABLE IF NOT EXISTS traffic (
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
const increment = sql(`INSERT INTO traffic VALUES(date('now'),?,?,?)
 ON CONFLICT(day,page) DO UPDATE SET views=views+1, visits=visits+excluded.visits`);
export function record(req) {
  const { page, start } = req.body;
  if (!pages.has(page) || typeof start !== "boolean") return false;
  if (
    req.headers.dnt === "1" ||
    req.headers["sec-gpc"] === "1" ||
    /bot|crawler|spider|preview/i.test(req.headers["user-agent"] || "")
  )
    return true;
  increment.run(page, 1, Number(start));
  return true;
}
export function report(days) {
  const period = [7, 30, 90].includes(days) ? days : 30;
  const since = "-" + (period - 1) + " days";
  const daily = sql(`WITH RECURSIVE dates(day) AS (
 SELECT date('now',?) UNION ALL SELECT date(day,'+1 day') FROM dates WHERE day<date('now'))
 SELECT dates.day,coalesce(sum(visits),0) visits,coalesce(sum(views),0) views
 FROM dates LEFT JOIN traffic ON dates.day=traffic.day GROUP BY dates.day ORDER BY dates.day`).all(
    since,
  );
  const areas = sql(
    `SELECT page,sum(views) views,sum(visits) visits FROM traffic WHERE day>=date('now',?) GROUP BY page ORDER BY views DESC`,
  ).all(since);
  return { daily, areas };
}
