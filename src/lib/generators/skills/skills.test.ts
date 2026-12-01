import { test } from "node:test";
import assert from "node:assert/strict";
import { GENERATORS, SKILL_SECTIONS } from "@/lib/generators";
import { CUT_SAFE, CUT_WIDTH, MM, SAFETY_NOTE, checkCuttingSheet, cutPath } from "./kit";
import { CUT_AGES } from "./cutting";
import { createDoc } from "@/lib/sheets/doc";
import { WORKBOOKS, activityCount } from "@/lib/workbooks/definitions";

const skills = GENERATORS.filter((g) => g.category === "skills");

test("ten skill sections, about 400 sheets, unique slugs", () => {
  assert.equal(SKILL_SECTIONS.length, 10);
  const slugs = skills.flatMap((g) => g.combos().map((c) => g.spec(c).slug));
  assert.ok(slugs.length >= 380, `${slugs.length} sheets`);
  assert.equal(new Set(slugs).size, slugs.length);
});

test("age mapping for scissor levels follows the plan", () => {
  assert.deepEqual(CUT_AGES["3-4"], ["fringe", "straight", "zigzag"]);
  assert.ok(!CUT_AGES["3-4"].includes("pictures"));
  assert.deepEqual(CUT_AGES["5-6"], ["wavy", "spiral", "shapes", "pictures"]);
});

test("every cutting sheet passes its rules on A4 and US Letter", () => {
  for (const g of skills.filter((x) => x.check)) {
    for (const c of g.combos()) {
      for (const paper of ["A4", "LETTER"] as const) {
        const doc = g.spec(c).build(paper);
        assert.deepEqual(g.check!(doc), [], `${g.section} ${JSON.stringify(c)} ${paper}`);
      }
    }
  }
});

test("the cutting check catches thin lines, edge lines and a missing note", () => {
  const doc = createDoc("A4", "t");
  cutPath(doc, `M${CUT_SAFE} 300 L300 300`, 1.5 * MM);
  cutPath(doc, "M10 400 L300 400", CUT_WIDTH);
  const issues = checkCuttingSheet(doc);
  assert.ok(issues.some((i) => i.includes("thinner than 2 mm")));
  assert.ok(issues.some((i) => i.includes("15 mm")));
  assert.ok(issues.includes("safety note missing"));
  assert.ok(SAFETY_NOTE.includes("adult watching"));
});

test("workbooks have the right number of activity pages", () => {
  for (const w of WORKBOOKS.filter((x) => x.language === "en")) assert.equal(w.activities().length, activityCount(w), w.slug);
  assert.deepEqual(WORKBOOKS.map((w) => w.pages), [30, 24, 30, 20, 24, 30, 24, 20, 12, 12, 12, 12]);
  assert.deepEqual(WORKBOOKS.find((w) => w.language === "hi")?.regions, ["in"]);
});
