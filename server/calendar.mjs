// Discovery stores the provider's calendar date at noon UTC. A date-only event
// preserves that date when imported in another time zone.
const day = (date) =>
  new Date(date).toISOString().slice(0, 10).replaceAll("-", "");
const escapeText = (value) =>
  String(value)
    .replaceAll("\\", "\\\\")
    .replace(/\r\n?|\n/g, "\\n")
    .replace(/[,;]/g, "\\$&");

function fold(line) {
  let result = "",
    length = 0;
  for (const character of line) {
    const bytes = Buffer.byteLength(character);
    if (length + bytes > 75) {
      result += "\r\n ";
      length = 1;
    }
    result += character;
    length += bytes;
  }
  return result;
}

export function deadlineCalendar(
  list,
  { saved = [], apps = {} },
  now = Date.now(),
) {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//NESVIST//Deadlines//EN",
  ];
  const stamp =
    new Date(now).toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const bookmarks = new Set(saved);
  for (const item of list) {
    const { id, title, date, expires } = item;
    if (
      !item.live ||
      item.closed ||
      (expires && expires <= now) ||
      !Number.isFinite(date) ||
      day(date) < day(now)
    )
      continue;
    if (Object.hasOwn(apps, id) ? apps[id] !== 0 : !bookmarks.has(id)) continue;
    lines.push(
      "BEGIN:VEVENT",
      "UID:deadline-" + id + "@nesvist.com",
      "DTSTAMP:" + stamp,
      "DTSTART;VALUE=DATE:" + day(date),
      "SUMMARY:" + escapeText("Application deadline — " + title),
      "DESCRIPTION:Confirm the exact closing time with the provider.",
      "TRANSP:TRANSPARENT",
      "BEGIN:VALARM",
      "TRIGGER:-P1D",
      "ACTION:DISPLAY",
      "DESCRIPTION:Application due tomorrow",
      "END:VALARM",
      "END:VEVENT",
    );
  }
  if (lines.length === 3) return null;
  lines.push("END:VCALENDAR", "");
  return lines.map(fold).join("\r\n");
}
