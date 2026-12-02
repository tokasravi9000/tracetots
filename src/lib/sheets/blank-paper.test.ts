import { test } from "node:test";
import assert from "node:assert/strict";
import { BLANK_SIZES, blankPaperRows, blankPaperSheet, type BlankPaperOptions } from "./blank-paper";

test("every blank paper option fits on A4 and US Letter", () => {
  for (const paper of ["A4", "LETTER"] as const)
    for (const size of Object.keys(BLANK_SIZES) as BlankPaperOptions["size"][])
      for (const ruling of ["dashed", "four", "plain"] as const)
        for (const top of ["name", "picture", "none"] as const) {
          const o: BlankPaperOptions = { size, ruling, top, colour: "blue", margin: true };
          const doc = blankPaperSheet(paper, o);
          const lines = doc.items.filter((i) => i.type === "line");
          for (const l of lines) assert.ok(l.y2 <= doc.height - 40 && l.x2 <= doc.width - 40, `${paper} ${JSON.stringify(o)}`);
          assert.ok(blankPaperRows(paper, o) >= (top === "picture" ? 3 : 7), `${paper} ${JSON.stringify(o)}`);
        }
});
