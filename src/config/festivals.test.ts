import { test } from "node:test";
import assert from "node:assert/strict";
import { FESTIVALS, isShowing, showingFestivals } from "./festivals";

const day = (s: string) => new Date(`${s}T12:00:00Z`);

test("yearly windows include both ends", () => {
  const f = { show: [{ from: "11-01", to: "12-26" }] };
  assert.equal(isShowing(f, day("2026-10-31")), false);
  assert.equal(isShowing(f, day("2026-11-01")), true);
  assert.equal(isShowing(f, day("2027-12-26")), true);
  assert.equal(isShowing(f, day("2027-12-27")), false);
});

test("a yearly window can run over New Year", () => {
  const f = { show: [{ from: "12-20", to: "01-06" }] };
  assert.equal(isShowing(f, day("2026-12-31")), true);
  assert.equal(isShowing(f, day("2027-01-06")), true);
  assert.equal(isShowing(f, day("2027-01-07")), false);
  assert.equal(isShowing(f, day("2026-12-19")), false);
});

test("dated windows are for one year only", () => {
  const f = { show: [{ from: "2027-10-15", to: "2027-11-02" }] };
  assert.equal(isShowing(f, day("2027-10-20")), true);
  assert.equal(isShowing(f, day("2028-10-20")), false);
});

test("Christmas shows on 23 December", () => {
  assert.deepEqual(
    showingFestivals(day("2026-12-23")).map((f) => f.slug),
    ["christmas"],
  );
});

test("festival config is well formed", () => {
  const slugs = FESTIVALS.map((f) => f.slug);
  assert.equal(new Set(slugs).size, slugs.length, "festival slugs are unique");
  for (const f of FESTIVALS) {
    assert.match(f.slug, /^[a-z0-9-]+$/);
    assert.ok(f.tags.length, `${f.slug}: no tags`);
    for (const w of f.show) {
      const ok =
        (/^\d{2}-\d{2}$/.test(w.from) && /^\d{2}-\d{2}$/.test(w.to)) ||
        (/^\d{4}-\d{2}-\d{2}$/.test(w.from) && /^\d{4}-\d{2}-\d{2}$/.test(w.to));
      assert.ok(ok, `${f.slug}: window ${w.from}–${w.to} must be both MM-DD or both YYYY-MM-DD`);
    }
    const cs = f.collections.map((c) => c.slug);
    assert.equal(new Set(cs).size, cs.length, `${f.slug}: collection slugs are unique`);
    for (const c of f.collections) {
      assert.match(c.slug, /^[a-z0-9-]+$/);
      assert.ok(
        c.description.length <= 170,
        `${f.slug}/${c.slug}: meta description is ${c.description.length} characters`,
      );
    }
    assert.ok(f.description.length <= 170, `${f.slug}: meta description is ${f.description.length} characters`);
  }
});

test("festival pictures exist", async () => {
  const { existsSync } = await import("node:fs");
  for (const f of FESTIVALS)
    for (const p of f.pictures) assert.ok(existsSync(`public/art/${p}.svg`), `${f.slug}: public/art/${p}.svg`);
});

test("searches find their festival", async () => {
  const { festivalForQuery, festivalForTags } = await import("./festivals");
  for (const q of [
    "christmas",
    "Santa",
    "xmas tree",
    "snowmen colouring",
    "candy canes",
    "Merry Christmas!",
    "reindeer dot to dot",
  ])
    assert.equal(festivalForQuery(q)?.slug, "christmas", q);
  for (const q of ["", "a", "letter s", "apple", "santana", "mittens"].slice(0, 5))
    assert.equal(festivalForQuery(q), undefined, q);
  assert.equal(festivalForQuery("mittens")?.slug, "christmas");
  assert.equal(festivalForTags(["colouring-page", "christmas", "snowman"])?.slug, "christmas");
  assert.equal(festivalForTags(["colouring-page", "animals"]), undefined);
});

test("festival keywords are lower case words", () => {
  for (const f of FESTIVALS) {
    assert.ok(f.keywords.length, `${f.slug}: no keywords`);
    for (const k of f.keywords) assert.match(k, /^[a-z0-9]+( [a-z0-9]+)*$/, `${f.slug}: "${k}"`);
  }
});
