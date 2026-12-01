import { test } from "node:test";
import assert from "node:assert/strict";
import { drawingsFromFiles, readManifest } from "./data";
import { parseStepSvg, reorderSteps } from "./parse";
import { checkDrawing, svgStrokeWidth } from "./checks";
import { buildDrawingPage, formatAges, FORMAT_KEYS } from "@/lib/generators/how-to-draw";
import { inSeason, WORKBOOKS } from "@/lib/workbooks/definitions";

const all = drawingsFromFiles();

test("40 original drawings with licence, source and 3–8 steps", () => {
  assert.equal(all.length, 40);
  for (const m of readManifest()) {
    assert.ok(m.license && m.source, m.name);
    assert.equal(m.reviewed, false, "files start unreviewed");
  }
  for (const d of all) assert.ok(d.steps.length >= 3 && d.steps.length <= 8, d.slug);
  assert.deepEqual(new Set(all.map((d) => d.theme)), new Set(["animals", "nature", "things", "seasonal"]));
});

test("difficulty follows the step count", () => {
  for (const d of all) assert.equal(d.difficulty, d.steps.length <= 4 ? "EASY" : d.steps.length <= 6 ? "MEDIUM" : "HARD", d.slug);
});

test("every drawing passes the rule checks", () => {
  for (const d of all) assert.deepEqual(checkDrawing(d, d.instructions, { strokeWidth: svgStrokeWidth(d.svg) }), [], d.slug);
});

test("SVGs without step layers are rejected with a clear reason", () => {
  const r = parseStepSvg('<svg viewBox="0 0 200 200"><circle cx="9" cy="9" r="5"/></svg>');
  assert.equal(r.ok, false);
  assert.match(!r.ok ? r.errors.join(" ") : "", /No step layers found/);
  assert.equal(parseStepSvg('<svg viewBox="0 0 10 10"><g id="step-1" transform="scale(2)"><path d="M0 0L1 1"/></g></svg>').ok, false);
});

test("reordering renumbers step layers", () => {
  const svg = '<svg viewBox="0 0 200 200"><g id="step-1"><path d="M1 1 L50 50"/></g><g id="step-2"><path d="M2 2 L60 60"/></g><g id="step-3"><path d="M3 3 L70 70"/></g></svg>';
  const out = reorderSteps(svg, [2, 1, 3]);
  const r = parseStepSvg(out);
  assert.ok(r.ok);
  assert.match(out, /<g id="step-1"><path d="M2 2/);
});

test("age mapping of formats", () => {
  const easy = all.find((d) => d.difficulty === "EASY")!;
  const hard = all.find((d) => d.difficulty === "HARD")!;
  assert.deepEqual(formatAges(easy, "steps"), ["3-4", "4-5"]);
  assert.deepEqual(formatAges(easy, "steps-practice"), ["4-5"]);
  assert.deepEqual(formatAges(easy, "grid"), []);
  assert.deepEqual(formatAges(hard, "grid"), ["5-6"]);
  assert.deepEqual(formatAges({ difficulty: "HARD", symmetric: false }, "symmetry"), []);
});

test("every format builds on A4 and US Letter with at most 8 step panels", () => {
  for (const d of all.slice(0, 12)) {
    for (const f of FORMAT_KEYS.filter((f) => formatAges(d, f).length)) {
      for (const paper of ["A4", "LETTER"] as const) {
        const doc = buildDrawingPage(d, f, paper);
        assert.ok(doc.items.length > 5);
        if (f === "steps") assert.ok(doc.items.filter((i) => i.type === "circle" && i.r === 13).length <= 8);
      }
    }
  }
  assert.match(buildDrawingPage(all.find((d) => d.slug === "ladybird")!, "steps", "LETTER").title, /Ladybug/);
});

test("seasonal workbooks show in the right season per region", () => {
  const xmas = WORKBOOKS.find((w) => w.slug === "christmas-drawing-book")!;
  const summer = WORKBOOKS.find((w) => w.slug === "summer-drawing-book")!;
  assert.equal(inSeason(xmas, "uk", new Date("2026-12-10")), true);
  assert.equal(inSeason(xmas, "uk", new Date("2026-07-10")), false);
  assert.equal(inSeason(summer, "in", new Date("2026-05-01")), true);
  assert.equal(inSeason(summer, "uk", new Date("2026-05-01")), false);
});
