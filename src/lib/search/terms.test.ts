import { test } from "node:test";
import assert from "node:assert/strict";
import { searchTerms } from "./terms";

test("search words: filler dropped, colour spelling unified", () => {
  assert.deepEqual(searchTerms("Free Christmas worksheets for kids"), ["christma"]);
  assert.deepEqual(searchTerms("christmas coloring pages"), ["christma", "colouring", "page"]);
  assert.deepEqual(searchTerms("Colour-by-number"), ["colour-by-number"]);
  assert.deepEqual(searchTerms("worksheets"), ["worksheet"], "only filler: keep it");
  assert.deepEqual(searchTerms("स्वर अ"), ["स्वर", "अ"], "Hindi words stay whole");
  assert.equal(searchTerms("a b c d e f g h").length, 6);
});
