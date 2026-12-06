import { test } from "node:test";
import assert from "node:assert/strict";
import { MATHS_INDEX, MATHS_TOPICS, gradePageMeta, gradeSamples, mathsPageText } from "./maths-pages";

const words = (ps: string[]) => ps.join(" ").split(/\s+/).filter(Boolean).length;

const pages = [
  { path: "/maths", title: MATHS_INDEX.title, description: MATHS_INDEX.description, h1: MATHS_INDEX.h1, text: MATHS_INDEX.paragraphs },
  ...MATHS_TOPICS.map((t) => ({ path: `/maths/${t.slug}`, title: t.title, description: t.description, h1: t.h1, text: mathsPageText(t) })),
  ...MATHS_TOPICS.flatMap((t) => t.grades.map((g) => ({ path: `/maths/${t.slug}/${g}`, ...gradePageMeta(t, g), text: mathsPageText(t, g) }))),
];

test("every maths page has 120–200 words of its own text", () => {
  for (const p of pages) {
    const n = words(p.text);
    assert.ok(n >= 120 && n <= 200, `${p.path}: ${n} words`);
    assert.ok(p.text[0], `${p.path}: no intro`);
  }
  const intros = pages.map((p) => p.text[0]);
  assert.equal(new Set(intros).size, intros.length, "intros are unique");
});

test("titles, descriptions and H1s are unique and a sensible length", () => {
  for (const key of ["title", "description", "h1"] as const) {
    const all = pages.map((p) => p[key]);
    assert.equal(new Set(all).size, all.length, `${key}s are unique`);
  }
  for (const p of pages) {
    assert.ok(p.title.length <= 70, `${p.path}: title ${p.title.length} chars`);
    assert.ok(p.description.length >= 70 && p.description.length <= 170, `${p.path}: description ${p.description.length} chars`);
  }
});

test("class pages show three different sample sheets", () => {
  for (const t of MATHS_TOPICS)
    for (const g of t.grades) {
      const s = gradeSamples(t, g);
      assert.equal(new Set(s.map((x) => x.seed)).size, 3, `${t.slug}/${g}`);
    }
});
