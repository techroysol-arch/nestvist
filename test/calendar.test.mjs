import test from "node:test";
import assert from "node:assert/strict";
import { deadlineCalendar } from "../server/calendar.mjs";
import { problem } from "../server/profile.mjs";

test("export only upcoming saved or preparing live opportunities", () => {
  const now = Date.UTC(2026, 11, 31, 19);
  const date = Date.UTC(2026, 11, 31, 12);
  const list = [
    {},
    {},
    { date: null },
    { date: date - 86400000 },
    { live: false },
    { closed: true },
    { expires: now - 1 },
    {},
    {},
  ].map((extra, id) => ({
    live: true,
    id,
    date,
    title: "Global grant, " + "É".repeat(60) + "\r\nEND:VEVENT",
    ...extra,
  }));
  assert.equal(deadlineCalendar(list, {}, now), null);
  const result = deadlineCalendar(
    list,
    { saved: [0, 2, 3, 4, 5, 6, 7], apps: { 1: 0, 7: 1 } },
    now,
  );
  assert.equal(result.match(/\r\nEND:VEVENT\r\n/g).length, 2);
  assert.match(result, /UID:deadline-0@nesvist.com/);
  assert.match(result, /UID:deadline-1@nesvist.com/);
  assert.match(result, /DTSTART;VALUE=DATE:20261231/);
  assert.match(result, /TRIGGER:-P1D/);
  assert.ok(
    result.split("\r\n").every((line) => Buffer.byteLength(line) <= 75),
  );
});

test("profile checks document totals and valid tracking stages", () => {
  assert.equal(
    problem({ apps: { 123: 5 }, docs: [{ name: "cv", size: 8000000 }] }),
    null,
  );
  assert.ok(problem({ apps: { 123: 6 } }));
  assert.ok(problem({ apps: { 123: "Preparing" } }));
  assert.ok(
    problem({
      docs: [
        { name: "a", size: 5000000 },
        { name: "b", size: 4000000 },
      ],
    }),
  );
});
