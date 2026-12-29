import { report } from "./traffic.mjs";
const days = Number(process.argv[2] || 30);
if (![7, 30, 90].includes(days)) throw Error("Choose 7, 30 or 90 days");
const { daily, areas } = await report(days);
const total = (field) => daily.reduce((n, row) => n + row[field], 0);
console.log(`NESVIST traffic · ${days} days ending ${daily.at(-1).day} UTC`);
console.log(`${total("visits")} visits · ${total("views")} page views`);
if (areas.length) {
  console.table(areas);
  console.table(daily.filter((d) => d.views));
}
