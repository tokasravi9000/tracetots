import { test } from "node:test";
import assert from "node:assert/strict";
import {
  bucketStarts,
  change,
  isoDay,
  parseFilters,
  periodFor,
  previousPeriod,
  reportQuery,
  truncate,
} from "./filters";
import { csvCell, csvRow } from "./csv";

const NOW = new Date("2026-12-03T15:30:00Z"); // a Thursday

test("presets end at the start of tomorrow (UTC) and include today", () => {
  const today = periodFor("today", NOW);
  assert.equal(today.start.toISOString(), "2026-12-03T00:00:00.000Z");
  assert.equal(today.end.toISOString(), "2026-12-04T00:00:00.000Z");
  assert.equal(isoDay(periodFor("7d", NOW).start), "2026-11-27");
  assert.equal(isoDay(periodFor("30d", NOW).start), "2026-11-04");
  assert.equal(isoDay(periodFor("year", NOW).start), "2026-01-01");
});

test("previous period has the same length and ends where the period starts", () => {
  const p = periodFor("7d", NOW);
  const prev = previousPeriod(p);
  assert.equal(prev.end.getTime(), p.start.getTime());
  assert.equal(isoDay(prev.start), "2026-11-20");
});

test("custom range: inclusive, swapped if backwards, invalid dates fall back to 30 days", () => {
  const p = periodFor("custom", NOW, "2026-11-01", "2026-11-30");
  assert.equal(isoDay(p.start), "2026-11-01");
  assert.equal(isoDay(p.end), "2026-12-01");
  assert.deepEqual(periodFor("custom", NOW, "2026-11-30", "2026-11-01"), p);
  assert.deepEqual(periodFor("custom", NOW, "2026-02-31", "2026-03-01"), periodFor("30d", NOW));
  assert.deepEqual(periodFor("custom", NOW, "nonsense", undefined), periodFor("30d", NOW));
});

test("parseFilters: defaults, bad values ignored, bucket follows the span", () => {
  const f = parseFilters({}, NOW);
  assert.equal(f.tab, "users");
  assert.equal(f.range, "30d");
  assert.equal(f.days, 30);
  assert.equal(f.bucket, "day");
  assert.equal(f.sort, "createdAt");
  assert.equal(f.page, 1);
  const g = parseFilters({ tab: "x", range: "1y", sort: "password", dir: "sideways", page: "-3", q: " a%b " }, NOW);
  assert.equal(g.tab, "users");
  assert.equal(g.range, "30d");
  assert.equal(g.sort, "createdAt");
  assert.equal(g.dir, "desc");
  assert.equal(g.page, 1);
  assert.equal(g.q, "a%b");
  assert.equal(parseFilters({ range: "90d" }, NOW).bucket, "week");
  assert.equal(parseFilters({ range: "year" }, NOW).bucket, "month");
  // Day bars over more than 400 days are too many: coarser bucket.
  assert.equal(
    parseFilters({ range: "custom", from: "2024-01-01", to: "2026-12-01", bucket: "day" }, NOW).bucket,
    "week",
  );
});

test("weeks start on Monday, months on the 1st, like Postgres date_trunc", () => {
  assert.equal(isoDay(truncate(NOW, "week")), "2026-11-30");
  assert.equal(isoDay(truncate(new Date("2026-11-30T00:00:00Z"), "week")), "2026-11-30");
  assert.equal(isoDay(truncate(new Date("2026-12-06T23:59:00Z"), "week")), "2026-11-30"); // Sunday
  assert.equal(isoDay(truncate(NOW, "month")), "2026-12-01");
});

test("bucketStarts covers the whole period with no gaps", () => {
  const p = periodFor("30d", NOW);
  const days = bucketStarts(p, "day");
  assert.equal(days.length, 30);
  assert.equal(isoDay(days[0]!), "2026-11-04");
  assert.equal(isoDay(days.at(-1)!), "2026-12-03");
  assert.deepEqual(bucketStarts(periodFor("year", NOW), "month").map(isoDay).slice(-2), ["2026-11-01", "2026-12-01"]);
});

test("reportQuery keeps the filters, drops defaults and applies overrides", () => {
  const f = parseFilters({ tab: "downloads", range: "7d", q: "x" }, NOW);
  assert.equal(reportQuery(f), "?tab=downloads&range=7d&q=x");
  assert.equal(reportQuery(f, { tab: undefined, q: undefined }), "?range=7d");
  assert.equal(reportQuery(parseFilters({}, NOW)), "");
});

test("change: percentage, or null when there was nothing before", () => {
  assert.equal(change(15, 10), 50);
  assert.equal(change(5, 10), -50);
  assert.equal(change(0, 0), 0);
  assert.equal(change(3, 0), null);
});

test("CSV: quotes, commas, new lines and formula injection", () => {
  assert.equal(csvCell('He said "hi"'), '"He said ""hi"""');
  assert.equal(csvCell("a,b"), '"a,b"');
  assert.equal(csvCell("line\nbreak"), '"line\nbreak"');
  assert.equal(csvCell('=HYPERLINK("x")'), '"\'=HYPERLINK(""x"")"');
  assert.equal(csvCell("+44 7000"), "'+44 7000");
  assert.equal(csvCell("@me"), "'@me");
  assert.equal(csvCell(-3), "-3"); // numbers are not text: no prefix
  assert.equal(csvCell(null), "");
  assert.equal(csvCell(new Date("2026-12-03T00:00:00Z")), "2026-12-03T00:00:00.000Z");
  assert.equal(csvRow(["हिंदी", 2]), "हिंदी,2\r\n");
});
