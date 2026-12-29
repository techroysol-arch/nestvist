import { sql } from "./db.mjs";

export const clean = (value, max) =>
  String(value ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
// Web search answers cite sources inside the text, as "([site](https://…))".
// Those would show as raw links and give away a locked provider link.
export const plain = (value) =>
  String(value ?? "")
    .replace(/\s*\((?:[\s;,]*\[[^\]]*\]\(\S*?\))+\s*\)/g, "")
    .replace(/\s*\(\[[^\]]*(?:\]\(\S*)?$/, "") // a citation cut off at the end
    .replace(/\[([^\]]*)\]\(https?:[^\s)]*\)/g, "$1");
export const tokens = (value) =>
  value
    .normalize("NFKD")
    .toLowerCase()
    .match(/[\p{L}\p{N}]+/gu) || [];
// Ignores years so next year's edition updates the same listing.
export const slug = (org, title) =>
  [org, title]
    .map((v) =>
      tokens(v)
        .filter((t) => !/^(20)?\d\d$/.test(t))
        .join("-"),
    )
    .join("|");

export const findListing = async (url, key) =>
  (await sql("SELECT id,info,seen FROM listings WHERE url=?").get(url)) ||
  (await sql(
    "SELECT id,info,seen FROM listings WHERE slug=? ORDER BY id DESC",
  ).get(key));
