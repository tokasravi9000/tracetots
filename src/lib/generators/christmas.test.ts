import { test } from "node:test";
import assert from "node:assert/strict";
import { loadArt } from "@/lib/art/library";
import { MARGIN } from "@/lib/sheets/blocks";
import { GENERATORS } from "./index";
import { christmasTracingGenerator as gen, listWords } from "./christmas";
import { pictureFor } from "./letters";

test("Christmas pictures stay out of everyday sheets", () => {
  assert.equal(loadArt().filter((a) => a.theme === "christmas").length, 0);
  assert.ok(loadArt({ seasonal: true }).filter((a) => a.theme === "christmas").length >= 15);
  for (const letter of "abcdefghijklmnopqrstuvwxyz") assert.notEqual(pictureFor(letter)?.theme, "christmas", letter);
});

test("every Christmas sheet in every section is tagged christmas", () => {
  for (const g of GENERATORS.filter((g) => g.language === undefined || g.language === "en"))
    for (const c of g.combos().filter((c) => c.theme === "christmas"))
      assert.ok(g.spec(c).tags.includes("christmas"), `${g.section} ${c.variant}`);
});

test("Christmas tracing: 50 sheets with unique slugs", () => {
  const specs = gen.combos().map((c) => gen.spec(c));
  assert.equal(specs.length, 50);
  assert.equal(new Set(specs.map((s) => s.slug)).size, specs.length);
});

test("Christmas tracing sheets stay inside the page on A4 and Letter", () => {
  for (const c of gen.combos()) {
    const spec = gen.spec(c);
    for (const paper of ["A4", "LETTER"] as const) {
      const doc = spec.build(paper);
      for (const it of doc.items) {
        const where = `${spec.slug} (${paper})`;
        if (it.type === "line") {
          assert.ok(
            Math.max(it.x1, it.x2) <= doc.width - MARGIN + 0.5 && Math.max(it.y1, it.y2) <= doc.height - 40,
            `${where}: line off the page`,
          );
        } else if (it.type === "path" && it.scale !== 1) {
          // Letters and pictures: their origin must be inside the margins.
          assert.ok(
            it.x >= MARGIN - 1 && it.x < doc.width - MARGIN && it.y < doc.height - 48,
            `${where}: drawing at ${it.x},${it.y}`,
          );
        }
      }
    }
  }
});

test("word lists use every picture before repeating", () => {
  const names = [1, 2, 3].flatMap((s) => listWords(s).map((a) => a.name));
  assert.equal(new Set(names).size, names.length);
});
