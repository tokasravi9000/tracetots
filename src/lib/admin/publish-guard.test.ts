import { test } from "node:test";
import assert from "node:assert/strict";
import { blockText, summariseBlocks } from "./publish-guard";

test("bulk approve: blocked sheets are summarised into a few readable lines", () => {
  const s = summariseBlocks([
    { kind: "drawing", slug: "lion" },
    { kind: "drawing", slug: "lion" },
    { kind: "drawing", slug: "snowman" },
    { kind: "hindi", lists: ["Swar words"] },
    { kind: "hindi", lists: ["Swar words"] },
  ]);
  assert.equal(s.length, 2);
  assert.deepEqual(s[0], { reason: blockText({ kind: "hindi", lists: ["Swar words"] }), count: 2 });
  assert.equal(s[1]!.count, 3);
  assert.match(s[1]!.reason, /2 drawings: lion, snowman/);
});

test("long drawing lists are shortened", () => {
  const s = summariseBlocks(Array.from({ length: 9 }, (_, i) => ({ kind: "drawing" as const, slug: `d${i}` })));
  assert.match(s[0]!.reason, /9 drawings: d0, d1, d2, d3, d4, d5 and 3 more/);
});
