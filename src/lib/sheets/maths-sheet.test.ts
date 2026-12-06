import { test } from "node:test";
import assert from "node:assert/strict";
import { LEVELS, OPERATIONS, GRADES, levelForGrade, operationsForGrade, answerText, questionText } from "@/lib/maths/generate";
import type { SheetDoc } from "./doc";
import { buildMathsSheet, type MathsSheetOptions } from "./maths-sheet";

const MARGIN = 40;
/** Same width rule as maths-sheet.ts (digits/signs 0.586 em, space 0.269 em, letters ≤ 0.6 em). */
const width = (t: string, size: number) => [...t].reduce((w, c) => w + (c === " " ? 0.269 : /[0-9+−×÷=]/.test(c) ? 0.586 : 0.6), 0) * size;

/** Everything stays inside the margins and above the School footer (which starts at height − 34). */
function assertInside(doc: SheetDoc, where: string) {
  const right = doc.width - MARGIN + 2;
  const bottom = doc.height - 40;
  for (const it of doc.items) {
    if (it.type === "line") assert.ok(Math.max(it.x1, it.x2) <= right && Math.max(it.y1, it.y2) <= bottom && Math.min(it.x1, it.x2) >= MARGIN - 2, `${where}: line`);
    if (it.type === "rect") assert.ok(it.x + it.w <= right && it.y + it.h <= bottom, `${where}: box at ${it.x},${it.y}`);
    if (it.type === "circle") assert.ok(it.cx + it.r <= right && it.cy + it.r <= bottom, `${where}: circle`);
    if (it.type === "text" && /^[\x20-\x7e−×÷₹]*$/.test(it.text)) {
      const w = width(it.text, it.size);
      const x1 = it.align === "center" ? it.x + w / 2 : it.align === "right" ? it.x : it.x + w;
      assert.ok(x1 <= right + 1 && it.y <= bottom, `${where}: "${it.text}" ends at ${x1.toFixed(0)}/${right}, y ${it.y.toFixed(0)}`);
    }
  }
}

const base = { wordProblems: false, seed: 1, nameLine: true, language: "en" } as const;

test("every level, size, layout and paper fits on the page", () => {
  for (const op of OPERATIONS)
    for (const level of LEVELS)
      for (const count of [10, 20, 30] as const)
        for (const layout of ["horizontal", "vertical"] as const)
          for (const paper of ["A4", "LETTER"] as const)
            for (const wordProblems of [false, true]) {
              const o: MathsSheetOptions = { ...base, parts: [{ op, level }], count, layout, paper, wordProblems, seed: count + level };
              const where = `${op} L${level} ×${count} ${layout} ${paper}${wordProblems ? " +words" : ""}`;
              const { pages, answers, questions } = buildMathsSheet(o);
              for (const p of pages) assertInside(p, where);
              assertInside(answers, `${where} (answer key)`);
              assert.ok(pages.length <= 3, `${where}: ${pages.length} pages`);
              assert.equal(pages[0]!.paper, paper);
              // Every answer is in the key, in the order the questions are numbered.
              const key = answers.items.filter((i) => i.type === "text").map((i) => (i as { text: string }).text);
              questions.forEach((q, i) => assert.ok(key.includes(`${i + 1}.  ${questionText(q)} = ${answerText(q)}`), `${where}: answer ${i + 1}`));
            }
});

test("mixed sheets for every class fit, and the sheet and key always match", () => {
  for (const { slug } of GRADES) {
    const parts = operationsForGrade(slug).map((op) => ({ op, level: levelForGrade(op, slug)! }));
    for (const count of [10, 20, 30] as const) {
      const o: MathsSheetOptions = { ...base, parts, count, layout: "vertical", paper: "A4", grade: slug, wordProblems: true };
      const a = buildMathsSheet(o);
      const b = buildMathsSheet(o);
      assert.deepEqual(a, b, `${slug}: same seed, same sheet`);
      for (const p of a.pages) assertInside(p, `mixed ${slug} ×${count}`);
      assert.ok(a.pages[0]!.items.some((i) => i.type === "text" && i.text.includes(`Mixed maths for`)));
    }
  }
});

test("no name line when it is switched off", () => {
  const o: MathsSheetOptions = { ...base, parts: [{ op: "add", level: 2 }], count: 10, layout: "horizontal", paper: "A4", nameLine: false };
  const texts = buildMathsSheet(o).pages[0]!.items.filter((i) => i.type === "text").map((i) => (i as { text: string }).text);
  assert.ok(!texts.includes("Name:") && !texts.includes("Date:"));
  assert.ok(buildMathsSheet({ ...o, nameLine: true }).pages[0]!.items.some((i) => i.type === "text" && i.text === "Name:"));
});
